/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: a browser with no local storage at all, and a storage folder the browser will
 * not list — the app must still answer "nothing to show", never crash.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S2 of `workorder-coverage-repo-sweep-3`. The row's own shape (a missing namespace, a canary
 * that cannot be read) was already covered by `opfsExportCanary.test.ts`; what was really dark is the
 * LOWER layer: the three readers that give up when `localStorage` is not there at all, and the
 * inspection walk when a folder refuses to list or a file refuses to give its size. Row S2b extends
 * this file with the one-shot store branch of the rescue dump reader (`getAll()` not returning a list).
 * Fixture note: every existing OPFS test installs a localStorage shim and a well-behaved in-memory
 * folder, so a browser WITHOUT localStorage and a folder whose `values()` throws were impossible to
 * reach; those two shapes are the whole point here.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOpfsPruneSyncWarning,
  dumpIndexedDbDatabaseToOpfs,
  inspectOpfsNamespaces,
  readOpfsPruneSyncWarning,
  shouldRunExportCanary,
} from '../opfsNamespaceAndCanary';
import { resetPedigreeOpfsProbesForTests, setOpfsRootResolverForTest } from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

type RootHandle = ReturnType<typeof createInMemoryOpfsMock>['rootHandle'];

/** A folder that refuses to be listed, which is what the inspection walk has to survive. */
function unlistable(root: RootHandle, ns: string): RootHandle {
  return {
    ...root,
    async getDirectoryHandle(name: string, options?: { create?: boolean }) {
      const dir = await root.getDirectoryHandle(name, options);
      if (name !== ns) return dir;
      return {
        kind: 'directory' as const,
        name: dir.name,
        async *values() {
          throw new Error(`the browser refused to list /${ns}`);
        },
      } as unknown as typeof dir;
    },
  } as unknown as RootHandle;
}

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetPedigreeOpfsProbesForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a browser with no localStorage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', undefined);
    // OPFS itself is present, so the storage check passes and the localStorage guard is the one
    // that answers.
    vi.stubGlobal('navigator', {
      storage: { getDirectory: async () => ({}), estimate: async () => ({ usage: 0, quota: 1 }) },
    });
  });

  it('reports no prune warning and clears without throwing', () => {
    expect(readOpfsPruneSyncWarning()).toBeNull();
    expect(() => clearOpfsPruneSyncWarning()).not.toThrow();
  });

  it('still wants the export canary, because it cannot know the last one ran', () => {
    expect(shouldRunExportCanary(Date.UTC(2026, 2, 10))).toBe(true);
  });
});

describe('the inspection walk', () => {
  it('keeps going when one namespace refuses to be listed', async () => {
    const { rootHandle } = createInMemoryOpfsMock();
    await rootHandle.getDirectoryHandle('backups', { create: true });
    await rootHandle.getDirectoryHandle('cold', { create: true });

    const root = unlistable(rootHandle, 'backups');
    setOpfsRootResolverForTest((() => root) as unknown as () => Promise<RootHandle | null>);
    vi.stubGlobal('navigator', {
      storage: { getDirectory: async () => root, estimate: async () => ({ usage: 0, quota: 1 }) },
    });

    const report = await inspectOpfsNamespaces();

    expect(report.supported).toBe(true);
    const backups = report.namespaces.find((ns) => ns.namespace === 'backups');
    expect(backups?.fileCount).toBe(0);
    expect(backups?.entries).toEqual([]);
    expect(report.namespaces.map((ns) => ns.namespace)).toEqual(['tmp', 'backups', 'cold']);
  });
});

describe('the rescue dump store reader', () => {
  it('treats a one-shot store whose getAll result is not a list as empty', async () => {
    const { rootHandle } = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => rootHandle);

    const answer = (result: unknown) => {
      const request: { result?: unknown; onsuccess?: (() => void) | null } = { result };
      queueMicrotask(() => request.onsuccess?.());
      return request;
    };

    const db = {
      objectStoreNames: ['odd', 'animals'],
      onversionchange: null,
      close: vi.fn<() => void>(),
      transaction(names: string[]) {
        const name = String(names[0]);
        return {
          objectStore() {
            if (name === 'odd') {
              return { getAll: () => answer({ not: 'a list' }) };
            }
            return {
              openCursor() {
                const request: { result?: unknown; onsuccess?: (() => void) | null } = {};
                const rows = [{ id: 'a1' }];
                let index = 0;
                const emit = () => {
                  queueMicrotask(() => {
                    request.result =
                      index < rows.length
                        ? {
                            value: rows[index],
                            advance: () => {
                              index += 1;
                              emit();
                            },
                          }
                        : null;
                    request.onsuccess?.();
                  });
                };
                emit();
                return request;
              },
            };
          },
        };
      },
    };
    vi.stubGlobal('indexedDB', { open: () => answer(db) });

    const meta = await dumpIndexedDbDatabaseToOpfs('pedigree-db', 'VersionError on open');

    expect(meta).not.toBeNull();
    const dir = await rootHandle.getDirectoryHandle('backups');
    const handle = await dir.getFileHandle(String(meta?.fileName));
    const dump = JSON.parse(await (await handle.getFile()).text());
    expect(dump.stores.odd).toBeUndefined();
    expect(dump.stores.animals).toEqual([{ id: 'a1' }]);
  });
});
