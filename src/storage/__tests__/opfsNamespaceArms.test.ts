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
 * inspection walk when a folder refuses to list or a file refuses to give its size.
 * Fixture note: every existing OPFS test installs a localStorage shim and a well-behaved in-memory
 * folder, so a browser WITHOUT localStorage and a folder whose `values()` throws were impossible to
 * reach; those two shapes are the whole point here.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearOpfsPruneSyncWarning,
  inspectOpfsNamespaces,
  readOpfsPruneSyncWarning,
  shouldRunExportCanary,
} from '../opfsNamespaceAndCanary';
import { setOpfsRootResolverForTest } from '../opfsStorage';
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
