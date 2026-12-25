/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  clearOpfsPruneSyncWarning,
  dumpRawRecordsToOpfsRecoveryBackup,
  inspectOpfsNamespaces,
  isOpfsSupported,
  readOpfsPruneSyncWarning,
  OpfsDirectoryHandle,
  resetPedigreeOpfsProbesForTests,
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

const FIXED_NOW = Date.parse('2026-12-13T06:00:00.000Z');

beforeEach(() => {
  vi.spyOn(Date, 'now').mockReturnValue(FIXED_NOW);
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetPedigreeOpfsProbesForTests();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('runOpfsExportCanary skips', () => {
  it('skips without a resolvable OPFS runtime', async () => {
    expect(isOpfsSupported()).toBe(false);
    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res).toEqual({ ok: true, skipped: true });
  });

  it('skips while the document is hidden and never creates /tmp', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    // This suite runs in the node environment, so the hidden-tab guard is driven by a stubbed global.
    vi.stubGlobal('document', { visibilityState: 'hidden' });

    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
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

    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res).toEqual({ ok: true, skipped: true });
  });
});

describe('runOpfsExportCanary failures', () => {
  it('reports a probe that cannot be read back, cleans it up and cools down for an hour', async () => {
    installLocalStorageShim();
    const mock = corruptCanaryReads(() => '');

    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('OPFS canary probe could not be read back after writing.');
    expect(mock.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(shouldRunExportCanary(FIXED_NOW + 10_000)).toBe(false);
    expect(shouldRunExportCanary(FIXED_NOW + 65 * 60 * 1000)).toBe(true);
  });

  it('reports the verifier reason when the round trip comes back as a different format', async () => {
    installLocalStorageShim();
    corruptCanaryReads((text) => text.replace('pedigree-canary-v1', 'pedigree-canary-v0'));

    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Canary format header mismatch after OPFS read-back.');
    expect(shouldRunExportCanary(FIXED_NOW + 10_000)).toBe(false);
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

    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res.ok).toBe(false);
    expect(res.reason).toBe('Simulated OPFS storage quota exceeded');
    expect(mock.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(shouldRunExportCanary(FIXED_NOW + 10_000)).toBe(false);
  });

  it('clears the failure cooldown after a later run succeeds', async () => {
    installLocalStorageShim();
    const failing = corruptCanaryReads(() => '');
    expect((await runOpfsExportCanary(makeCompactSampleSnapshot())).ok).toBe(false);
    expect(shouldRunExportCanary(FIXED_NOW + 10_000)).toBe(false);

    const healthy = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => healthy.rootHandle);
    const res = await runOpfsExportCanary(makeCompactSampleSnapshot());
    expect(res.ok).toBe(true);
    expect(shouldRunExportCanary(FIXED_NOW)).toBe(false);
    expect(shouldRunExportCanary(FIXED_NOW + 13 * 60 * 60 * 1000)).toBe(true);
    expect(healthy.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
    expect(failing.rootNode.dirs.get('tmp')?.files.has(CANARY_FILE)).toBe(false);
  });
});

describe('OPFS namespace inspection and prune warning', () => {
  it('reports the namespaces that exist with their byte footprint and the missing ones as empty', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const tmp = await mock.rootHandle.getDirectoryHandle('tmp', { create: true });
    const handle = await tmp.getFileHandle('export.bin', { create: true });
    const writable = await handle.createWritable?.();
    if (!writable) throw new Error('in-memory OPFS file handle cannot be written');
    await writable.write(new Uint8Array([1, 2, 3, 4]));
    await writable.close();

    const report = await inspectOpfsNamespaces();

    expect(report.supported).toBe(true);
    const byNamespace = Object.fromEntries(report.namespaces.map((ns) => [ns.namespace, ns]));
    expect(byNamespace.tmp.exists).toBe(true);
    expect(byNamespace.tmp.fileCount).toBe(1);
    expect(byNamespace.tmp.totalBytes).toBeGreaterThan(0);
    expect(byNamespace.tmp.entries.map((e) => e.name)).toEqual(['export.bin']);
    expect(byNamespace.tmp.entries[0].byteSize).toBe(4);
    expect(byNamespace.backups).toMatchObject({ exists: false, fileCount: 0, totalBytes: 0, entries: [] });
    expect(report.totalFiles).toBe(byNamespace.tmp.fileCount);
    // Inspection is read-only: it must not create the namespaces it found missing.
    expect(mock.rootNode.dirs.get('backups')).toBeUndefined();
  });

  it('reads back a recorded prune warning, defaults an unknown reason, and clears it', () => {
    installLocalStorageShim();

    expect(readOpfsPruneSyncWarning()).toBeNull();
    localStorage.setItem(
      'pedigree.opfsPruneWarning.v1',
      JSON.stringify({
        count: 3,
        lastFileName: 'auto-2026-12-10.zip',
        kind: 'auto',
        reason: 'write_failed',
        timestampIso: '2026-12-10T06:00:00.000Z',
        message: 'Backup could not be written to the sync folder',
      })
    );

    expect(readOpfsPruneSyncWarning()).toMatchObject({
      count: 3,
      lastFileName: 'auto-2026-12-10.zip',
      reason: 'write_failed',
      retained: true,
    });

    localStorage.setItem(
      'pedigree.opfsPruneWarning.v1',
      JSON.stringify({ lastFileName: 'manual-1.zip', reason: 'something-new' })
    );
    expect(readOpfsPruneSyncWarning()).toMatchObject({
      count: 1,
      reason: 'not_configured',
      retained: false,
    });

    clearOpfsPruneSyncWarning();
    expect(readOpfsPruneSyncWarning()).toBeNull();
  });

  it('writes a raw recovery dump the backup index can find again', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    const meta = await dumpRawRecordsToOpfsRecoveryBackup({
      sourceDbName: 'pedigree_workspace',
      reason: 'schema migration failed',
      stores: {
        animals: [{ id: 'a1', name: 'Row One' }],
        photos: [
          { id: 'p1', bytes: new Uint8Array([1, 2, 3]).buffer },
          { id: 'p2', bytes: new Uint8Array([4, 5]) },
        ],
      },
    });

    expect(meta).toMatchObject({ kind: 'recovery_dump', compressed: false, animalCount: 0 });
    expect(meta?.byteSize).toBeGreaterThan(0);
    expect(meta?.checksumSha256).toMatch(/^[0-9a-f]{64}$/);

    const backups = await mock.rootHandle.getDirectoryHandle('backups', { create: false });
    const dumpFile = await backups.getFileHandle(meta!.fileName, { create: false });
    const text = await (await dumpFile.getFile()).text();
    expect(JSON.parse(text)).toMatchObject({
      format: 'pedigree-raw-recovery-dump',
      sourceDbName: 'pedigree_workspace',
      reason: 'schema migration failed',
      stores: {
        animals: [{ id: 'a1', name: 'Row One' }],
        photos: [
          { id: 'p1', bytes: { __binaryType: 'ArrayBuffer', byteLength: 3, base64: 'AQID' } },
          { id: 'p2', bytes: { __binaryType: 'Uint8Array', byteLength: 2, base64: 'BAU=' } },
        ],
      },
    });
  });
});
