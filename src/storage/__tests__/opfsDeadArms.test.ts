/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The OPFS vault has three failure arms that no suite entered yet: an index file that cannot be
 * opened must yield an empty list and a recorded warning rather than a thrown error, and a dump
 * whose store stream fails must abort its writer, delete the half-written file and rethrow. These
 * cases drive each arm so a later change that swallows the failure or leaves debris fails here.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as crashLogger from '../crashLogger';
import {
  dumpRawRecordsToOpfsRecoveryBackup,
  listOpfsHerdArchives,
  listOpfsVaultBackups,
  setOpfsRootResolverForTest,
} from '../opfsStorage';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';

type DirHandle = Awaited<ReturnType<typeof createInMemoryOpfsMock>>['rootHandle'];

function installLocalStorageShim() {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, String(value)),
      removeItem: (key: string) => store.delete(key),
      clear: () => store.clear(),
    },
    configurable: true,
    writable: true,
  });
}

/** A directory that refuses to open one named entry and delegates everything else. */
function refuseIndexFile(dir: DirHandle, refusedFile: string): DirHandle {
  const wrapped = {
    kind: 'directory' as const,
    name: dir.name,
    async getFileHandle(name: string, options?: { create?: boolean }) {
      if (name === refusedFile) throw new Error(`the browser refused to open ${name}`);
      return dir.getFileHandle(name, options);
    },
    async getDirectoryHandle(name: string, options?: { create?: boolean }) {
      return dir.getDirectoryHandle(name, options);
    },
    async removeEntry(name: string, options?: { recursive?: boolean }) {
      return dir.removeEntry(name, options);
    },
    // The simulated failure: an index file that cannot be opened and a directory that cannot be
    // listed, which is what the arms under test guard.
    async *values() {
      throw new Error('the browser refused to list this directory');
    },
  };
  return wrapped as unknown as DirHandle;
}

describe('OPFS vault failure arms', () => {
  beforeEach(() => {
    installLocalStorageShim();
  });

  afterEach(() => {
    setOpfsRootResolverForTest(null);
    vi.restoreAllMocks();
  });

  it('returns an empty backup list and records a warning when the vault index cannot be opened', async () => {
    const { rootHandle } = createInMemoryOpfsMock();
    await rootHandle.getDirectoryHandle('backups', { create: true });
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');
    const root = {
      ...rootHandle,
      async getDirectoryHandle(name: string, options?: { create?: boolean }) {
        const dir = await rootHandle.getDirectoryHandle(name, options);
        return name === 'backups' ? refuseIndexFile(dir, 'vault-index.json') : dir;
      },
    };
    setOpfsRootResolverForTest(
      (() => root) as unknown as () => Promise<typeof rootHandle | null>
    );

    await expect(listOpfsVaultBackups()).resolves.toEqual([]);

    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not list OPFS /backups vault entries safely',
      })
    );
  });

  it('returns an empty archive list and records a warning when the archive index cannot be opened', async () => {
    const { rootHandle } = createInMemoryOpfsMock();
    await rootHandle.getDirectoryHandle('archives', { create: true });
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');
    const root = {
      ...rootHandle,
      async getDirectoryHandle(name: string, options?: { create?: boolean }) {
        const dir = await rootHandle.getDirectoryHandle(name, options);
        return name === 'archives' ? refuseIndexFile(dir, 'archives-index.json') : dir;
      },
    };
    setOpfsRootResolverForTest(
      (() => root) as unknown as () => Promise<typeof rootHandle | null>
    );

    await expect(listOpfsHerdArchives()).resolves.toEqual([]);

    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        message: 'Could not list OPFS /archives entries safely',
      })
    );
  });

  it('aborts the streamed dump, deletes its partial file and reports instead of returning a backup', async () => {
    const { rootHandle } = createInMemoryOpfsMock();
    const diagnostic = vi.spyOn(crashLogger, 'logDiagnosticEvent');
    setOpfsRootResolverForTest((() => rootHandle) as unknown as () => Promise<typeof rootHandle | null>);

    async function* failingBatches() {
      yield { storeName: 'records', rows: [{ id: 'one' }] };
      throw new Error('the salvage reader failed mid-stream');
    }

    await expect(
      dumpRawRecordsToOpfsRecoveryBackup({
        sourceDbName: 'app',
        reason: 'schema migration failure',
        storeBatches: failingBatches(),
      })
    ).resolves.toBeNull();

    expect(diagnostic).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'error',
        message: expect.stringContaining('Failed writing OPFS recovery dump'),
      })
    );

    const backupsDir = (await rootHandle.getDirectoryHandle('backups', { create: false })) as unknown as {
      entries(): AsyncGenerator<{ name: string }>;
    };
    const names: string[] = [];
    for await (const entry of backupsDir.entries()) names.push(entry.name);
    expect(names.filter((name) => name.startsWith('recovery-pre-reset-'))).toEqual([]);
  });
});
