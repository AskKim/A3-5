/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { resetOpfsProbesForTests, setOpfsRootResolverForTest } from '@engine/storage/opfsStream';
import type { IStorageAdapter } from '@engine/storage';
import {
  clearCapturedIdeas,
  configureCapturedIdeasBackingStore,
  deleteCapturedIdea,
  loadCapturedIdeas,
  saveCapturedIdea,
} from '../capturedIdeasStore';
import type { OpfsDirectoryHandle } from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

function createMemoryLocalStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

describe('capturedIdeasStore — offline persistence, sanitization & cleanup', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sanitizes, saves, loads, deletes, and clears captured ideas via offline fallback storage', async () => {
    const initial = await loadCapturedIdeas();
    expect(initial).toEqual([]);

    const saved = await saveCapturedIdea('  <b>Add</b> feed lot & weight reminders  ');
    expect(saved.entry.text).toBe('Add feed lot &amp; weight reminders');
    expect(saved.entry.createdAtIso).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(saved.ideas).toHaveLength(1);

    const loaded = await loadCapturedIdeas();
    expect(loaded).toHaveLength(1);
    expect(loaded[0].id).toBe(saved.entry.id);

    const savedSecond = await saveCapturedIdea('Track winter breeding shelter temps');
    expect(savedSecond.ideas).toHaveLength(2);

    const afterDelete = await deleteCapturedIdea(saved.entry.id);
    expect(afterDelete).toHaveLength(1);
    expect(afterDelete[0].id).toBe(savedSecond.entry.id);

    const afterClear = await clearCapturedIdeas();
    expect(afterClear).toEqual([]);
    expect(await loadCapturedIdeas()).toEqual([]);
  });

  it('rejects invalid or empty idea inputs before writing to storage', async () => {
    await expect(saveCapturedIdea('<script>alert(1)</script>')).rejects.toThrow();
    expect(await loadCapturedIdeas()).toEqual([]);
  });
});

describe('capturedIdeasStore — IndexedDB primary, OPFS mirror and the native backing store', () => {
  const IDEAS_KEY = 'pedigree.capturedIdeas.v1';

  let memoryLocalStorage: Storage;

  function createThrowingStorage(error: unknown): Storage {
    return {
      get length() {
        return 0;
      },
      clear() {},
      getItem: () => null,
      key: () => null,
      removeItem() {},
      setItem() {
        throw error;
      },
    };
  }

  function createMemoryAdapter(initial: string | null = null) {
    const map = new Map<string, string>();
    if (initial !== null) map.set(IDEAS_KEY, initial);
    const writes: string[] = [];
    const adapter: IStorageAdapter = {
      name: 'memory-bridge',
      capabilities: {
        driver: 'native-bridge',
        isPersistent: true,
        supportsBinary: false,
        supportsTransactions: false,
        supportsFlush: false,
        supportsClose: false,
        supportsQuerying: false,
        supportsStreaming: false,
      },
      async isSupported() {
        return true;
      },
      async initialize() {},
      async getItem(key: string) {
        return map.get(key) ?? null;
      },
      async setItem(key: string, value: string | Uint8Array) {
        const text = typeof value === 'string' ? value : new TextDecoder().decode(value);
        writes.push(text);
        map.set(key, text);
      },
      async removeItem(key: string) {
        map.delete(key);
      },
      async clear() {
        map.clear();
      },
      async keys() {
        return [...map.keys()];
      },
      async hasItem(key: string) {
        return map.has(key);
      },
      async getQuotaInfo() {
        return { bytesUsed: 0 };
      },
    };
    return { adapter, writes, map };
  }

  function idea(id: string, createdAtIso: string, text = `Idea ${id} about feeding`): string {
    return JSON.stringify({ id, text, createdAtIso });
  }

  async function readIdbRows(idb: IDBFactory): Promise<unknown[]> {
    return new Promise<unknown[]>((resolve, reject) => {
      const req = idb.open('pedigree_ideas_v1', 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('captured_ideas')) {
          db.createObjectStore('captured_ideas', { keyPath: 'id' });
        }
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => {
        const db = req.result;
        const tx = db.transaction('captured_ideas', 'readonly');
        const all = tx.objectStore('captured_ideas').getAll();
        all.onerror = () => reject(all.error);
        all.onsuccess = () => {
          db.close();
          resolve(all.result as unknown[]);
        };
      };
    });
  }

  async function writeMockFile(dir: OpfsDirectoryHandle, name: string, text: string) {
    const handle = await dir.getFileHandle(name, { create: true });
    const createWritable = handle.createWritable;
    if (!createWritable) throw new Error('the in-memory OPFS mock exposes no writable stream');
    const writable = await createWritable.call(handle);
    await writable.write(text);
    await writable.close();
  }

  function readOpfsIdeasFile() {
    const dir = mockIdeasDir();
    const file = dir?.files.get('captured-ideas.json');
    if (!file) return null;
    return new TextDecoder().decode(file.bytes);
  }

  let opfsMock: ReturnType<typeof createInMemoryOpfsMock> | null = null;
  function mockIdeasDir() {
    return opfsMock?.rootNode.dirs.get('ideas') ?? null;
  }

  beforeEach(() => {
    memoryLocalStorage = createMemoryLocalStorage();
    vi.stubGlobal('localStorage', memoryLocalStorage);
    opfsMock = null;
    configureCapturedIdeasBackingStore(null);
  });

  afterEach(() => {
    configureCapturedIdeasBackingStore(null);
    setOpfsRootResolverForTest(null);
    resetOpfsProbesForTests();
    vi.unstubAllGlobals();
  });

  it('writes each idea to IndexedDB and reads the DB ahead of a stale localStorage copy', async () => {
    const idb = new IDBFactory();
    vi.stubGlobal('indexedDB', idb);
    memoryLocalStorage.setItem(
      IDEAS_KEY,
      JSON.stringify([{ id: 'stale', text: 'Old local copy only', createdAtIso: '2026-01-01T00:00:00.000Z' }])
    );

    const first = await saveCapturedIdea('Add a feed lot reminder');
    const second = await saveCapturedIdea('Track winter shelter temps');

    const rows = await readIdbRows(idb);
    expect(rows.map((row) => (row as { id: string }).id).sort()).toEqual(
      [first.entry.id, second.entry.id].sort()
    );

    const loaded = await loadCapturedIdeas();
    expect(loaded.map((entry) => entry.id)).toEqual([second.entry.id, first.entry.id]);
    expect(loaded.some((entry) => entry.id === 'stale')).toBe(false);
  });

  it('drops invalid and duplicate rows from a stored list and keeps the newest first', async () => {
    opfsMock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfsMock!.rootHandle);
    const dir = await opfsMock.rootHandle.getDirectoryHandle('ideas', { create: true });
    const stored = [
      JSON.parse(idea('a', '2026-01-01T00:00:00.000Z')),
      JSON.parse(idea('a', '2026-01-01T00:00:00.000Z', 'Duplicate id about feeding')),
      { id: 'b', text: '', createdAtIso: '2026-01-02T00:00:00.000Z' },
      { id: 'c', text: 'No timestamp here' },
      'not-an-object',
      JSON.parse(idea('d', '2026-03-01T00:00:00.000Z')),
    ];
    await writeMockFile(dir, 'captured-ideas.json', JSON.stringify(stored));

    const loaded = await loadCapturedIdeas();
    expect(loaded.map((entry) => entry.id)).toEqual(['d', 'a']);
  });

  it('falls back from a broken IndexedDB to the OPFS mirror and then to localStorage', async () => {
    vi.stubGlobal('indexedDB', {
      open() {
        throw new Error('IDB blocked in this frame');
      },
    });
    opfsMock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfsMock!.rootHandle);
    const dir = await opfsMock.rootHandle.getDirectoryHandle('ideas', { create: true });
    await writeMockFile(
      dir,
      'captured-ideas.json',
      JSON.stringify([JSON.parse(idea('opfs', '2026-02-01T00:00:00.000Z'))])
    );
    memoryLocalStorage.setItem(
      IDEAS_KEY,
      JSON.stringify([{ id: 'local', text: 'Local copy about feeding', createdAtIso: '2026-01-05T00:00:00.000Z' }])
    );

    expect((await loadCapturedIdeas()).map((entry) => entry.id)).toEqual(['opfs']);

    // A blank mirror is not a list: the localStorage copy is still readable behind it.
    await writeMockFile(dir, 'captured-ideas.json', '   ');
    expect((await loadCapturedIdeas()).map((entry) => entry.id)).toEqual(['local']);
  });

  it('writes the OPFS mirror on save and reads it back when IndexedDB is empty', async () => {
    const idb = new IDBFactory();
    vi.stubGlobal('indexedDB', idb);
    opfsMock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => opfsMock!.rootHandle);

    const saved = await saveCapturedIdea('Add a weight reminder');
    const mirror = readOpfsIdeasFile();
    expect(mirror).not.toBeNull();
    const parsed = JSON.parse(String(mirror)) as Array<{ id: string }>;
    expect(parsed.map((row) => row.id)).toEqual([saved.entry.id]);
    expect(String(mirror)).toContain('\n  ');

    // A fresh, empty DB leaves only the mirror behind, and that is enough to load.
    vi.stubGlobal('indexedDB', new IDBFactory());
    const loaded = await loadCapturedIdeas();
    expect(loaded.map((entry) => entry.id)).toEqual([saved.entry.id]);
  });

  it('reads the native backing store first and writes every mutation through it', async () => {
    const { adapter, writes } = createMemoryAdapter(
      JSON.stringify([JSON.parse(idea('native', '2026-04-01T00:00:00.000Z'))])
    );
    configureCapturedIdeasBackingStore(adapter);

    expect((await loadCapturedIdeas()).map((entry) => entry.id)).toEqual(['native']);

    const saved = await saveCapturedIdea('Add a shavings order note');
    expect(saved.ideas.map((entry) => entry.id)).toEqual([saved.entry.id, 'native']);
    expect(JSON.parse(writes[0]).map((row: { id: string }) => row.id)).toEqual([
      saved.entry.id,
      'native',
    ]);

    const afterDelete = await deleteCapturedIdea('native');
    expect(afterDelete.map((entry) => entry.id)).toEqual([saved.entry.id]);
    expect(JSON.parse(writes[1])).toHaveLength(1);

    const afterClear = await clearCapturedIdeas();
    expect(afterClear).toEqual([]);
    expect(writes[writes.length - 1]).toBe('[]');
  });

  it('survives a backing store that throws on read and on write', async () => {
    const { adapter } = createMemoryAdapter(
      JSON.stringify([JSON.parse(idea('native', '2026-04-01T00:00:00.000Z'))])
    );
    const failing: IStorageAdapter = {
      ...adapter,
      async getItem() {
        throw new Error('native read failed');
      },
      async setItem() {
        throw new Error('native write failed');
      },
    };
    configureCapturedIdeasBackingStore(failing);
    memoryLocalStorage.setItem(
      IDEAS_KEY,
      JSON.stringify([{ id: 'local', text: 'Local idea about feeding', createdAtIso: '2026-01-05T00:00:00.000Z' }])
    );

    expect((await loadCapturedIdeas()).map((entry) => entry.id)).toEqual(['local']);

    const saved = await saveCapturedIdea('Add a mineral order note');
    expect(saved.entry.text).toBe('Add a mineral order note');
    expect(JSON.parse(memoryLocalStorage.getItem(IDEAS_KEY) || '[]')).toHaveLength(2);
  });

  it('reports a save that no store accepted instead of claiming success', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('localStorage', createThrowingStorage(new Error('storage denied')));

    await expect(saveCapturedIdea('Add a fence repair reminder')).rejects.toThrow(
      'Could not persist captured idea to offline browser storage.'
    );
  });

  it('purges the temp OPFS folder and retries once when a quota error clears', async () => {
    vi.stubGlobal('indexedDB', undefined);
    let attempts = 0;
    const quotaOnce: Storage = {
      get length() {
        return 0;
      },
      clear() {},
      getItem: () => null,
      key: () => null,
      removeItem() {},
      setItem() {
        attempts += 1;
        if (attempts === 1) {
          const error = new Error('quota exceeded');
          error.name = 'QuotaExceededError';
          throw error;
        }
      },
    };
    vi.stubGlobal('localStorage', quotaOnce);

    const saved = await saveCapturedIdea('Add a cleaning schedule note');
    expect(saved.entry.text).toBe('Add a cleaning schedule note');
    expect(attempts).toBe(2);
  });

  it('rethrows a quota error that not even the retry can clear', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const quota = new Error('quota exceeded');
    quota.name = 'QuotaExceededError';
    vi.stubGlobal('localStorage', createThrowingStorage(quota));

    await expect(saveCapturedIdea('Add a hoof trimming note')).rejects.toMatchObject({
      name: 'QuotaExceededError',
    });
  });

  it('refuses a new idea once the stored list reaches its 500-entry cap', async () => {
    vi.stubGlobal('indexedDB', undefined);
    const capped = Array.from({ length: 500 }, (_, i) =>
      JSON.parse(idea(`cap-${i}`, `2026-01-01T00:${String(i % 60).padStart(2, '0')}:00.000Z`))
    );
    memoryLocalStorage.setItem(IDEAS_KEY, JSON.stringify(capped));

    expect(await loadCapturedIdeas()).toHaveLength(500);
    await expect(saveCapturedIdea('Add one idea too many')).rejects.toThrow(
      'Captured ideas limit (500) reached.'
    );
  });

  it('falls back to the local copy when the OPFS mirror cannot be parsed', async () => {
    vi.stubGlobal('indexedDB', undefined);
    memoryLocalStorage.setItem(
      IDEAS_KEY,
      JSON.stringify([JSON.parse(idea('local-1', '2026-02-01T00:00:00.000Z'))])
    );
    const mock = createInMemoryOpfsMock();
    opfsMock = mock;
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const ideasDir = await mock.rootHandle.getDirectoryHandle('ideas', { create: true });
    await writeMockFile(ideasDir, 'captured-ideas.json', '{ this is not json');

    const ideas = await loadCapturedIdeas();

    expect(ideas.map((entry) => entry.id)).toEqual(['local-1']);
  });

  it('deletes one idea and clears the rest from IndexedDB, not only the cache', async () => {
    const idb = new IDBFactory();
    vi.stubGlobal('indexedDB', idb);
    const first = await saveCapturedIdea('Trim hooves weekly');
    const second = await saveCapturedIdea('Check the water trough');

    const afterDelete = await deleteCapturedIdea(first.entry.id);
    expect(afterDelete.map((entry) => entry.id)).toEqual([second.entry.id]);
    expect((await readIdbRows(idb)).map((row) => (row as { id: string }).id)).toEqual([
      second.entry.id,
    ]);

    expect(await clearCapturedIdeas()).toEqual([]);
    expect(await readIdbRows(idb)).toEqual([]);
  });
});
