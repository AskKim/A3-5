/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  isOpfsSupported,
  OpfsDirectoryHandle,
  resetOpfsProbesForTests,
  runOpfsExportCanary,
  setOpfsRootResolverForTest,
  shouldRunExportCanary,
} from '../opfsStorage';

const CANARY_FILE = 'canary-probe.json';

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, String(v));
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => {
        store.clear();
      },
    },
    configurable: true,
    writable: true,
  });
  return store;
}

/**
 * Wraps the in-memory root so the canary probe writes for real but reads back through `transform`.
 * That is the only way to reach the "wrote fine, came back wrong" branches without a fake OPFS.
 */
function corruptCanaryReads(transform: (text: string) => string) {
  const mock = createInMemoryOpfsMock();
  const root = mock.rootHandle;
  const wrapped: OpfsDirectoryHandle = {
    ...root,
    async getDirectoryHandle(name, opts) {
      const dir = await root.getDirectoryHandle(name, opts);
      if (name !== 'tmp') return dir;
      return {
        ...dir,
        async getFileHandle(fileName, fileOpts) {
          const handle = await dir.getFileHandle(fileName, fileOpts);
          if (fileName !== CANARY_FILE) return handle;
          return {
            ...handle,
            async getFile() {
              const text = await (await handle.getFile()).text();
              return new Blob([transform(text)], { type: 'application/json' });
            },
          };
        },
      } as OpfsDirectoryHandle;
    },
  };
  setOpfsRootResolverForTest(async () => wrapped);
  return mock;
}

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetOpfsProbesForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('runOpfsExportCanary skips', () => {
  it('skips without a resolvable OPFS runtime', async () => {
    expect(isOpfsSupported()).toBe(false);
    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res).toEqual({ ok: true, skipped: true });
  });

  it('skips while the document is hidden and never creates /tmp', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    // This suite runs in the node environment, so the hidden-tab guard is driven by a stubbed global.
    vi.stubGlobal('document', { visibilityState: 'hidden' });

    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res).toEqual({ ok: true, skipped: true });
    expect(mock.rootNode.dirs.get('tmp')).toBeUndefined();
  });

  it('skips when the /tmp namespace cannot be created', async () => {
    const mock = createInMemoryOpfsMock();
    const root = mock.rootHandle;
    setOpfsRootResolverForTest(
      async () =>
        ({
          ...root,
          async getDirectoryHandle(name, opts) {
            if (name === 'tmp') throw new Error('OPFS root refused the tmp namespace');
            return root.getDirectoryHandle(name, opts);
          },
        }) as OpfsDirectoryHandle
    );

    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res).toEqual({ ok: true, skipped: true });
  });
});

describe('runOpfsExportCanary failures', () => {
  it('reports a probe that cannot be read back, cleans it up and cools down for an hour', async () => {
    installLocalStorageShim();
    const mock = corruptCanaryReads(() => '');

    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('OPFS canary probe could not be read back after writing.');
    expect(mock.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(shouldRunExportCanary(Date.now() + 10_000)).toBe(false);
    expect(shouldRunExportCanary(Date.now() + 65 * 60 * 1000)).toBe(true);
  });

  it('reports the verifier reason when the round trip comes back as a different format', async () => {
    installLocalStorageShim();
    corruptCanaryReads((text) => text.replace('pedigree-canary-v1', 'pedigree-canary-v0'));

    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Canary format header mismatch after OPFS read-back.');
    expect(shouldRunExportCanary(Date.now() + 10_000)).toBe(false);
  });

  it('reports a quota error from the probe write and leaves no temp file behind', async () => {
    installLocalStorageShim();
    const mock = createInMemoryOpfsMock({
      onCreateWritable: (fileName) => {
        if (fileName === CANARY_FILE) {
          return {
            failOnceWithQuotaExceeded: true,
            spyClose: vi.fn<() => void>(),
          };
        }
        return { spyClose: vi.fn<() => void>() };
      },
    });
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Simulated OPFS storage quota exceeded');
    expect(mock.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(shouldRunExportCanary(Date.now() + 10_000)).toBe(false);
  });

  it('clears the failure cooldown after a later run succeeds', async () => {
    installLocalStorageShim();
    const failing = corruptCanaryReads(() => '');
    expect((await runOpfsExportCanary(buildFullPredefinedSampleSnapshot())).ok).toBe(false);
    expect(shouldRunExportCanary(Date.now() + 10_000)).toBe(false);

    const healthy = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => healthy.rootHandle);
    const res = await runOpfsExportCanary(buildFullPredefinedSampleSnapshot());
    expect(res.ok).toBe(true);
    expect(shouldRunExportCanary(Date.now())).toBe(false);
    expect(shouldRunExportCanary(Date.now() + 13 * 60 * 60 * 1000)).toBe(true);
    expect(healthy.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(failing.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
  });
});
