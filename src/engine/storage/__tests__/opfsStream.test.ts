/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Fake-handle tests for the content-agnostic OPFS leaf. Every case drives the real module through
 * `setOpfsRootResolverForTest`, so no browser, no service worker and no real Origin Private File
 * System is involved.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  flushActiveOpfsHandles,
  getActiveOpfsHandleCount,
  getActiveTempFiles,
  getOpfsSubdir,
  isOpfsQuotaError,
  isTempOpfsFileActive,
  listDirEntries,
  markTempOpfsFileActive,
  probeOpfsRuntime,
  purgeOpfsTmp,
  readOpfsFileText,
  readTempOpfsFileAsBlob,
  registerOpfsDiagnosticLogger,
  releaseActiveOpfsHandles,
  removeTempOpfsFile,
  resetOpfsProbesForTests,
  safeAwaitOpfsClose,
  safeAwaitOpfsFlush,
  safeAwaitOpfsGetSize,
  safeAwaitOpfsTruncate,
  setOpfsRootResolverForTest,
  sweepOrphanedOpfsTmpOnBoot,
  trackActiveOpfsHandle,
  unmarkTempOpfsFileActive,
  writeChunksToOpfsDir,
  writeFileToOpfsDir,
  writeTempOpfsFile,
  writeTempOpfsFileStreamed,
  type OpfsDirectoryHandle,
  type OpfsFileHandle,
  type OpfsWritableStream,
} from '../opfsStream';

interface FakeFileRecord {
  parts: BlobPart[];
  closes: number;
  failNextWrite?: unknown;
}

const makeFakeFileSystem = () => {
  const files = new Map<string, FakeFileRecord>();
  const dirs = new Map<string, OpfsDirectoryHandle>();
  const nextWriteFailure: { value?: unknown } = {};

  const record = (name: string): FakeFileRecord => {
    const existing = files.get(name);
    if (existing) return existing;
    const created: FakeFileRecord = { parts: [], closes: 0 };
    files.set(name, created);
    return created;
  };

  const fileHandle = (name: string): OpfsFileHandle => {
    const data = record(name);
    return {
      kind: 'file',
      name,
      getFile: async () => new Blob(data.parts),
      createWritable: async (): Promise<OpfsWritableStream> => ({
        write: async (chunk) => {
          const failure = nextWriteFailure.value ?? data.failNextWrite;
          if (failure) {
            nextWriteFailure.value = undefined;
            data.failNextWrite = undefined;
            throw failure;
          }
          data.parts.push(chunk as BlobPart);
        },
        flush: async () => undefined,
        close: async () => {
          data.closes += 1;
        },
      }),
    };
  };

  const dir = (name: string): OpfsDirectoryHandle => {
    const handle: OpfsDirectoryHandle = {
      kind: 'directory',
      name,
      getDirectoryHandle: async (child, options) => {
        const existing = dirs.get(child);
        if (existing) return existing;
        if (!options?.create) throw new Error('NotFoundError');
        const created = dir(child);
        dirs.set(child, created);
        return created;
      },
      getFileHandle: async (file, options) => {
        if (!files.has(file) && !options?.create) throw new Error('NotFoundError');
        return fileHandle(file);
      },
      removeEntry: async (entry) => {
        if (files.delete(entry)) return;
        if (dirs.delete(entry)) return;
        throw new Error('NotFoundError');
      },
      entries: () =>
        (async function* iterate() {
          for (const entryName of files.keys()) {
            yield [entryName, fileHandle(entryName)] as [string, OpfsFileHandle];
          }
        })(),
    };
    return handle;
  };

  const root = dir('root');
  return { root, dirs, files, record, fileHandle, nextWriteFailure };
};

const installRoot = () => {
  const fs = makeFakeFileSystem();
  fs.dirs.set('tmp', undefined as unknown as OpfsDirectoryHandle);
  const tmpDir = fs.root.getDirectoryHandle('tmp', { create: true });
  setOpfsRootResolverForTest(async () => fs.root);
  return { ...fs, tmpDir };
};

afterEach(() => {
  setOpfsRootResolverForTest(null);
  resetOpfsProbesForTests();
});

describe('Engine opfsStream handle hygiene', () => {
  it('closes a handle once and treats a repeat close as a no-op', async () => {
    const close = vi.fn(async () => undefined);
    const handle = { write: async () => undefined, close };
    await safeAwaitOpfsClose(handle);
    await safeAwaitOpfsClose(handle);
    await safeAwaitOpfsClose(null);
    await safeAwaitOpfsClose(undefined);
    expect(close).toHaveBeenCalledTimes(1);
  });

  it('flushes only handles that publish a flush, and lets a flush failure surface', async () => {
    const flush = vi.fn(async () => undefined);
    await safeAwaitOpfsFlush({ flush });
    await safeAwaitOpfsFlush({});
    await safeAwaitOpfsFlush(null);
    expect(flush).toHaveBeenCalledTimes(1);
    await expect(safeAwaitOpfsFlush({ flush: () => Promise.reject(new Error('closed')) })).rejects.toThrow(
      'closed'
    );
  });

  it('reports a size only when the handle answers with a number', async () => {
    await expect(safeAwaitOpfsGetSize({ getSize: () => 2048 })).resolves.toBe(2048);
    await expect(safeAwaitOpfsGetSize({ getSize: async () => 64 })).resolves.toBe(64);
    await expect(safeAwaitOpfsGetSize({})).resolves.toBe(0);
    await expect(safeAwaitOpfsGetSize(null)).resolves.toBe(0);
  });

  it('truncates through the handle it was given', async () => {
    const truncate = vi.fn((_size: number) => undefined);
    await safeAwaitOpfsTruncate({ truncate }, 0);
    expect(truncate).toHaveBeenCalledWith(0);
    await expect(safeAwaitOpfsTruncate({}, 10)).resolves.toBeUndefined();
    await expect(safeAwaitOpfsTruncate(null, 10)).resolves.toBeUndefined();
  });

  it('tracks active handles, releases them, and stops tracking on demand', async () => {
    const first = { write: async () => undefined, close: vi.fn(async () => undefined) };
    const second = { write: async () => undefined, close: vi.fn(async () => undefined) };
    const untrack = trackActiveOpfsHandle(first);
    trackActiveOpfsHandle(second);
    expect(getActiveOpfsHandleCount()).toBe(2);
    untrack();
    expect(getActiveOpfsHandleCount()).toBe(1);
    await expect(releaseActiveOpfsHandles()).resolves.toBe(1);
    expect(second.close).toHaveBeenCalledTimes(1);
    expect(getActiveOpfsHandleCount()).toBe(0);
  });

  it('counts a flush only for handles that flush cleanly', async () => {
    trackActiveOpfsHandle({ write: async () => undefined, flush: async () => undefined, close: async () => undefined });
    trackActiveOpfsHandle({
      write: async () => undefined,
      flush: async () => {
        throw new Error('already closed');
      },
      close: async () => undefined,
    });
    await expect(flushActiveOpfsHandles()).resolves.toBe(1);
  });
});

describe('Engine opfsStream temp-file registry', () => {
  it('marks, reports and unmarks an active temp file, ignoring empty names', () => {
    markTempOpfsFileActive('export-1.csv');
    markTempOpfsFileActive('');
    expect(isTempOpfsFileActive('export-1.csv')).toBe(true);
    expect(getActiveTempFiles()).toEqual(['export-1.csv']);
    unmarkTempOpfsFileActive('export-1.csv');
    expect(isTempOpfsFileActive('export-1.csv')).toBe(false);
    expect(getActiveTempFiles()).toEqual([]);
  });

  it('recognises the quota errors browsers actually throw', () => {
    expect(isOpfsQuotaError({ name: 'QuotaExceededError' })).toBe(true);
    expect(isOpfsQuotaError({ name: 'NS_ERROR_DOM_QUOTA_REACHED' })).toBe(true);
    expect(isOpfsQuotaError({ code: 22 })).toBe(true);
    expect(isOpfsQuotaError(new Error('The quota has been exceeded'))).toBe(true);
    expect(isOpfsQuotaError(new Error('disk is tired'))).toBe(false);
    expect(isOpfsQuotaError(null)).toBe(false);
  });
});

describe('Engine opfsStream directory access', () => {
  it('probes the resolver instead of the browser', async () => {
    installRoot();
    await expect(probeOpfsRuntime()).resolves.toEqual({ supported: true });
    setOpfsRootResolverForTest(async () => null);
    await expect(probeOpfsRuntime()).resolves.toEqual({ supported: false });
    setOpfsRootResolverForTest(async () => {
      throw new Error('blocked by policy');
    });
    await expect(probeOpfsRuntime()).resolves.toEqual({ supported: false, reason: 'blocked by policy' });
  });

  it('creates a namespace only when asked, and returns null when it is missing', async () => {
    const fs = installRoot();
    expect(await getOpfsSubdir('tmp')).not.toBeNull();
    expect(await getOpfsSubdir('backups', false)).toBeNull();
    expect(await getOpfsSubdir('backups', true)).not.toBeNull();
    expect(fs.dirs.has('backups')).toBe(true);
  });

  it('reads text back and answers null for a missing file', async () => {
    const fs = installRoot();
    await writeFileToOpfsDir(fs.root, 'notes.txt', 'hello opfs');
    await expect(readOpfsFileText(fs.root, 'notes.txt')).resolves.toBe('hello opfs');
    await expect(readOpfsFileText(fs.root, 'absent.txt')).resolves.toBeNull();
  });

  it('lists entries by name without touching a real directory', async () => {
    const fs = installRoot();
    await writeFileToOpfsDir(fs.root, 'a.txt', 'a');
    await writeFileToOpfsDir(fs.root, 'b.txt', 'b');
    const names = (await listDirEntries(fs.root)).map((entry) => entry.name).sort();
    expect(names).toEqual(['a.txt', 'b.txt']);
  });
});

describe('Engine opfsStream temp writes', () => {
  it('streams chunks into a temp file and unmarks it when the caller does not ask to keep it', async () => {
    const fs = installRoot();
    const result = await writeTempOpfsFileStreamed('Export CSV', 'csv', async (write) => {
      await write('id,name\n');
      await write('');
      await write(new Uint8Array([]));
      await write('1,Ada\n');
      return { rows: 1 };
    });
    expect(result).not.toBeNull();
    expect(result?.fileName).toMatch(/^export-csv-[a-z0-9]+-[a-z0-9]+\.csv$/);
    expect(result?.meta).toEqual({ rows: 1 });
    await expect(result?.blob.text()).resolves.toBe('id,name\n1,Ada\n');
    expect(result?.byteSize).toBe(result?.blob.size);
    expect(isTempOpfsFileActive(result?.fileName ?? '')).toBe(false);
    expect(fs.files.has(result?.fileName ?? '')).toBe(true);
  });

  it('keeps the file marked active when the caller still needs it', async () => {
    installRoot();
    const result = await writeTempOpfsFileStreamed('archive', 'zip', async (write) => {
      await write('payload');
    }, { keepActiveAfterWrite: true });
    expect(isTempOpfsFileActive(result?.fileName ?? '')).toBe(true);
    await removeTempOpfsFile(result?.fileName ?? '');
    expect(isTempOpfsFileActive(result?.fileName ?? '')).toBe(false);
  });

  it('removes the partial file and clears the mark when the producer throws', async () => {
    const fs = installRoot();
    await expect(
      writeTempOpfsFileStreamed('broken', 'csv', async (write) => {
        await write('partial');
        throw new Error('producer failed');
      })
    ).rejects.toThrow('producer failed');
    expect(getActiveTempFiles()).toEqual([]);
    expect([...fs.files.keys()]).toEqual([]);
  });

  it('purges /tmp and retries once when a write hits the quota', async () => {
    const fs = installRoot();
    const events: string[] = [];
    registerOpfsDiagnosticLogger((event) => events.push(`${event.level}:${event.message}`));
    fs.nextWriteFailure.value = { name: 'QuotaExceededError' };

    const result = await writeTempOpfsFileStreamed('csv', 'csv', async (write) => {
      await write('retried');
    });

    await expect(result?.blob.text()).resolves.toBe('retried');
    expect(events.some((entry) => entry.includes('Corrective action'))).toBe(true);
  });

  it('writes, reads and removes a whole temp file through the facade helpers', async () => {
    installRoot();
    const written = await writeTempOpfsFile('backup', 'snapshot data', 'json');
    expect(written?.fileName).toMatch(/^backup-[a-z0-9]+-[a-z0-9]+\.json$/);
    const blob = await readTempOpfsFileAsBlob(written?.fileName ?? '');
    await expect(blob?.text()).resolves.toBe('snapshot data');
    await removeTempOpfsFile(written?.fileName ?? '');
    await expect(readTempOpfsFileAsBlob(written?.fileName ?? '')).resolves.toBeNull();
  });
});

describe('Engine opfsStream tmp purge', () => {
  it('skips files that are still active unless the caller insists', async () => {
    const fs = installRoot();
    await writeFileToOpfsDir(fs.root, 'idle.bin', 'idle');
    await writeFileToOpfsDir(fs.root, 'active.bin', 'active!');
    markTempOpfsFileActive('active.bin');

    const conservative = await purgeOpfsTmp();
    expect(conservative.filesRemoved).toBe(1);
    expect(conservative.bytesFreed).toBe(4);
    expect([...fs.files.keys()]).toEqual(['active.bin']);

    const aggressive = await purgeOpfsTmp({ includeActive: true });
    expect(aggressive.filesRemoved).toBe(1);
    expect(aggressive.bytesFreed).toBe(7);
    expect([...fs.files.keys()]).toEqual([]);
  });

  it('reports nothing to purge when there is no tmp namespace', async () => {
    setOpfsRootResolverForTest(async () => makeFakeFileSystem().root);
    await expect(purgeOpfsTmp()).resolves.toEqual({ filesRemoved: 0, bytesFreed: 0 });
    await expect(sweepOrphanedOpfsTmpOnBoot()).resolves.toEqual({ filesRemoved: 0, bytesFreed: 0 });
  });
});

describe('chunk-streamed OPFS writes under quota pressure', () => {
  it('re-runs the producer after purging /tmp when the first chunk write hits the quota', async () => {
    const fs = installRoot();
    const events: string[] = [];
    registerOpfsDiagnosticLogger((event) => events.push(`${event.level}:${event.message}`));
    fs.nextWriteFailure.value = { name: 'QuotaExceededError' };
    const dir = await fs.root.getDirectoryHandle('files', { create: true });
    let runs = 0;

    await writeChunksToOpfsDir(dir, 'streamed.bin', () => {
      runs += 1;
      return ['first', 'second'];
    });

    expect(runs).toBe(2);
    expect(events.some((entry) => entry.includes('QuotaExceededError during streamed OPFS write'))).toBe(
      true
    );
    await expect(readOpfsFileText(dir, 'streamed.bin')).resolves.toBe('firstsecond');
  });
});

describe('whole-file OPFS writes under quota pressure', () => {
  it('purges /tmp, retries once and still lands the file when the quota rejects the first write', async () => {
    const fs = installRoot();
    const events: string[] = [];
    registerOpfsDiagnosticLogger((event) => events.push(`${event.level}:${event.message}`));
    fs.nextWriteFailure.value = { name: 'QuotaExceededError' };
    const dir = await fs.root.getDirectoryHandle('files', { create: true });

    await writeFileToOpfsDir(dir, 'records.bin', new TextEncoder().encode('payload'));

    expect(events.some((entry) => entry.includes('Corrective action'))).toBe(true);
    expect(events.some((entry) => entry.includes('QuotaExceededError during OPFS write'))).toBe(true);
    await expect(readOpfsFileText(dir, 'records.bin')).resolves.toBe('payload');
  });
});
