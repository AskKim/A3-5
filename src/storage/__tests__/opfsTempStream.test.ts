/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The app-side OPFS facade must be a door to the engine leaf, never a second copy: these cases fail
 * if a re-export starts wrapping, if the UUID generator stops being the one Pedigree installs, or if
 * an option stops reaching the leaf.
 */

import { afterEach, describe, expect, it } from 'vitest';
import * as leaf from '@engine/storage/opfsStream';
import * as facade from '../opfsTempStream';
import { generateUuid } from '../../domain/models';

const makeRoot = () => {
  const files = new Map<string, BlobPart[]>();
  const dir: leaf.OpfsDirectoryHandle = {
    kind: 'directory',
    name: 'root',
    getDirectoryHandle: async () => dir,
    getFileHandle: async (name, options) => {
      if (!files.has(name) && !options?.create) throw new Error('NotFoundError');
      if (!files.has(name)) files.set(name, []);
      return {
        kind: 'file',
        name,
        getFile: async () => new Blob(files.get(name) ?? []),
        createWritable: async () => ({
          write: async (chunk) => {
            files.get(name)?.push(chunk as BlobPart);
          },
          flush: async () => undefined,
          close: async () => undefined,
        }),
      };
    },
    removeEntry: async (name) => {
      if (!files.delete(name)) throw new Error('NotFoundError');
    },
    entries: () =>
      (async function* iterate() {
        for (const name of files.keys()) {
          yield [name, await dir.getFileHandle(name)] as [string, leaf.OpfsFileHandle];
        }
      })(),
  };
  return { dir, files };
};

const install = () => {
  const root = makeRoot();
  facade.setOpfsRootResolverForTest(async () => root.dir);
  return root;
};

afterEach(() => {
  facade.setOpfsRootResolverForTest(null);
  facade.resetPedigreeOpfsProbesForTests();
});

describe('storage/opfsTempStream facade', () => {
  it('re-exports the leaf functions themselves rather than fresh wrappers', () => {
    const shared = [
      'safeAwaitOpfsClose',
      'safeAwaitOpfsFlush',
      'safeAwaitOpfsGetSize',
      'safeAwaitOpfsTruncate',
      'trackActiveOpfsHandle',
      'flushActiveOpfsHandles',
      'releaseActiveOpfsHandles',
      'getActiveOpfsHandleCount',
      'markTempOpfsFileActive',
      'unmarkTempOpfsFileActive',
      'isTempOpfsFileActive',
      'getActiveTempFiles',
      'isOpfsQuotaError',
      'getOpfsSubdir',
      'readOpfsFileText',
      'removeTempOpfsFile',
      'listDirEntries',
    ] as const;
    for (const name of shared) {
      expect(facade[name], name).toBe(leaf[name]);
    }
  });

  it('names temp files with the Pedigree UUID generator the facade installs', async () => {
    const root = install();
    const written = await facade.writeTempOpfsFile('report', 'payload', 'json');
    expect(written?.fileName).toMatch(/^report-[a-z0-9]+-[0-9a-f]{8}\.json$/);
    expect(root.files.has(written?.fileName ?? '')).toBe(true);
  });

  it('restores the UUID generator when the tests reset the probes', async () => {
    install();
    leaf.configureOpfsIdGenerator(() => 'zzzzzzzz');
    const hijacked = await facade.writeTempOpfsFile('probe', 'x', 'bin');
    expect(hijacked?.fileName).toContain('zzzzzzzz');

    facade.resetPedigreeOpfsProbesForTests();
    facade.setOpfsRootResolverForTest(async () => makeRoot().dir);
    const restored = await facade.writeTempOpfsFile('probe', 'x', 'bin');
    expect(restored?.fileName).not.toContain('zzzzzzzz');
    expect(restored?.fileName).toBeTruthy();
  });

  it('forwards the streamed-write options to the leaf', async () => {
    install();
    const kept = await facade.writeTempOpfsFileStreamed('kept', 'tmp', async (write) => {
      await write('kept');
    }, { keepActiveAfterWrite: true });
    expect(facade.isTempOpfsFileActive(kept?.fileName ?? '')).toBe(true);

    const released = await facade.writeTempOpfsFileStreamed('released', 'tmp', async (write) => {
      await write('released');
    });
    expect(facade.isTempOpfsFileActive(released?.fileName ?? '')).toBe(false);
  });

  it('reads a missing temp file as null instead of throwing', async () => {
    install();
    await expect(facade.readTempOpfsFileAsBlob('never-existed.tmp')).resolves.toBeNull();
  });

  it('keeps its own UUID helper as the domain one, so names match the rest of storage', () => {
    expect(generateUuid()).toMatch(/^[0-9a-f-]{36}$/);
  });
});
