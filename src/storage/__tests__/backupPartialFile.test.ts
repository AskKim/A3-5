/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A backup that fails while writing should leave no half file behind.
 * A 0-byte leftover from an earlier failed backup disappears on the next open (or the next
 * successful backup); a file with bytes is never removed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Focused checks for `BACKUP-PARTIAL-FILE-1`.
 */

import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { resetDatabaseChangeForTests } from '../databaseChange';
import { resetDatabaseStoreForTests } from '../databaseStore';
import {
  listOpfsVaultBackups,
  saveOpfsVaultBackup,
  setOpfsRootResolverForTest,
  sweepOrphanedZeroByteVaultFilesOnBoot,
} from '../opfsStorage';
import { resetPedigreeOpfsProbesForTests } from '../opfsTempStream';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

vi.mock('sql.js/dist/sql-wasm.wasm?url', () => ({
  default: path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
}));

type OpfsMock = ReturnType<typeof createInMemoryOpfsMock>;

function installLocalStorageShim(): void {
  const store = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
  });
}

function installFreshIndexedDb(): void {
  vi.stubGlobal('indexedDB', new IDBFactory());
}

function backupsFiles(root: OpfsMock): Map<string, { bytes: Uint8Array }> {
  return (root.rootNode.dirs.get('backups')?.files ?? new Map()) as Map<
    string,
    { bytes: Uint8Array }
  >;
}

async function seedZeroByteFile(root: OpfsMock, fileName: string): Promise<void> {
  const dir = await root.rootHandle.getDirectoryHandle('backups', { create: true });
  const handle = await dir.getFileHandle(fileName, { create: true });
  if (!handle.createWritable) throw new Error('Mock file handle cannot create a writable');
  const writable = await handle.createWritable();
  await writable.close();
}

async function seedFileWithBytes(
  root: OpfsMock,
  fileName: string,
  bytes: Uint8Array
): Promise<void> {
  const dir = await root.rootHandle.getDirectoryHandle('backups', { create: true });
  const handle = await dir.getFileHandle(fileName, { create: true });
  if (!handle.createWritable) throw new Error('Mock file handle cannot create a writable');
  const writable = await handle.createWritable();
  await writable.write(bytes);
  await writable.close();
}

beforeEach(() => {
  resetPedigreeOpfsProbesForTests();
  resetDatabaseStoreForTests();
  resetDatabaseChangeForTests();
  installFreshIndexedDb();
  installLocalStorageShim();
});

afterEach(() => {
  setOpfsRootResolverForTest(null);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('BACKUP-PARTIAL-FILE-1', () => {
  it('leaves no file and no index row when the backup write throws after creating the file', async () => {
    let failedName = '';
    const mock = createInMemoryOpfsMock({
      onCreateWritable: (fileName) => {
        const spyClose = vi.fn<() => void>();
        if (fileName.startsWith('manual-vault-')) {
          failedName = fileName;
          return { throwOnWrite: new Error('Simulated disk write failure'), spyClose };
        }
        return { spyClose };
      },
    });
    setOpfsRootResolverForTest(async () => mock.rootHandle);

    await expect(
      saveOpfsVaultBackup(makeCompactSampleSnapshot(), {
        kind: 'manual',
        policyOverride: { compressVaultBackups: true },
      })
    ).rejects.toThrow('Simulated disk write failure');

    const files = backupsFiles(mock);
    expect(failedName).not.toBe('');
    expect(files.has(failedName)).toBe(false);
    const indexFile = files.get('vault-index.json');
    if (indexFile) {
      const entries = JSON.parse(new TextDecoder().decode(indexFile.bytes)) as Array<{
        fileName?: string;
      }>;
      expect(entries.some((entry) => entry.fileName === failedName)).toBe(false);
    }
    expect((await listOpfsVaultBackups()).some((entry) => entry.fileName === failedName)).toBe(
      false
    );
  });

  it('clears 0-byte unindexed manual-vault and pre-upgrade leftovers on the next successful backup', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const snap = makeCompactSampleSnapshot();

    const real = await saveOpfsVaultBackup(snap, {
      kind: 'manual',
      policyOverride: { compressVaultBackups: false },
    });
    expect(real).not.toBeNull();
    const realFile = real!.fileName;

    const zeroManual = 'manual-vault-202612230000000-000000.vault.zip';
    const zeroPreUpgrade = 'pre-upgrade-202612230000000-000000.vault.zip';
    await seedZeroByteFile(mock, zeroManual);
    await seedZeroByteFile(mock, zeroPreUpgrade);

    const next = await saveOpfsVaultBackup(snap, {
      kind: 'monthly',
      policyOverride: { compressVaultBackups: false },
    });
    expect(next).not.toBeNull();

    const files = backupsFiles(mock);
    expect(files.has(zeroManual)).toBe(false);
    expect(files.has(zeroPreUpgrade)).toBe(false);
    expect(files.has(realFile)).toBe(true);
    const listed = await listOpfsVaultBackups();
    expect(listed.some((entry) => entry.fileName === realFile)).toBe(true);
    expect(listed.some((entry) => entry.fileName === next!.fileName)).toBe(true);
  });

  it('clears a 0-byte manual-vault leftover on the next open and keeps a file with bytes', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const stale = 'manual-vault-202612230000000-000000.vault.zip';
    const withBytes = 'manual-vault-202612230000001-111111.vault.zip';
    await seedZeroByteFile(mock, stale);
    await seedFileWithBytes(mock, withBytes, new TextEncoder().encode('cut later, has bytes'));

    const removed = await sweepOrphanedZeroByteVaultFilesOnBoot();

    expect(removed).toBe(1);
    const files = backupsFiles(mock);
    expect(files.has(stale)).toBe(false);
    expect(files.has(withBytes)).toBe(true);
    expect(files.get(withBytes)!.bytes.byteLength).toBeGreaterThan(0);
    expect(files.has('vault-index.json')).toBe(false);
  });
});
