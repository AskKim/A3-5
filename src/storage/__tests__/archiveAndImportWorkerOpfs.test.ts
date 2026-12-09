/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The worker's OPFS half: when OPFS is available, a streamed ZIP is written to a temp file and the
 * reply carries its name and metadata instead of a transferred buffer. jsdom has no OPFS, so this
 * suite mocks the capability probe and the temp-file writer and checks the reply shape.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The worker registers `self.onmessage` at import time, so the fake scope must exist before the
// imports below run. `vi.hoisted` executes first, which is why this suite fits the `node` project.
vi.hoisted(() => {
  const scope: {
    onmessage: ((event: { data: unknown }) => void) | null;
    postMessage: () => void;
  } = { onmessage: null, postMessage: () => undefined };
  Object.defineProperty(globalThis, 'self', { configurable: true, writable: true, value: scope });
});

const opfs = vi.hoisted(() => ({
  isOpfsSupported: vi.fn(() => true),
  writeTempOpfsFileStreamed: vi.fn(
    async (
      _prefix: string,
      _ext: string,
      produce: (writeChunk: (chunk: Uint8Array) => Promise<void>) => Promise<unknown>
    ): Promise<{
      fileName: string;
      byteSize: number;
      meta: {
        photoCount: number;
        animalCount: number;
        binderCount: number;
        totalImageBinaryBytes: number;
      };
    } | null> => {
      // Run the producer the way the real writer does, so the worker's chunk bridge is exercised.
      await produce(async () => undefined);
      return {
        fileName: 'archive-staged.zip',
        byteSize: 4242,
        meta: {
          photoCount: 2,
          animalCount: 3,
          binderCount: 1,
          totalImageBinaryBytes: 4096,
        },
      };
    }
  ),
}));

vi.mock('@engine/storage/opfsStream', () => ({
  isOpfsSupported: opfs.isOpfsSupported,
}));

vi.mock('../opfsTempStream', () => ({
  writeTempOpfsFileStreamed: opfs.writeTempOpfsFileStreamed,
}));

import '../archiveAndImport.worker';
import type { ArchiveWorkerResponse } from '../archiveAndImport.worker';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';

interface WorkerTestScope {
  onmessage: ((event: { data: unknown }) => void) | null;
  postMessage: (message: ArchiveWorkerResponse, transfer?: Transferable[]) => void;
}

const scope = self as unknown as WorkerTestScope;
const posted: { message: ArchiveWorkerResponse; transfer: Transferable[] | undefined }[] = [];
const snapshot = makeCompactSampleSnapshot();

async function send(data: unknown) {
  const before = posted.length;
  scope.onmessage?.({ data });
  await vi.waitFor(() => expect(posted.length).toBeGreaterThan(before));
  return posted[posted.length - 1];
}

beforeEach(() => {
  posted.length = 0;
  scope.postMessage = (message, transfer) => posted.push({ message, transfer });
});

afterEach(() => {
  vi.clearAllMocks();
  scope.postMessage = () => undefined;
});

describe('archiveAndImport worker OPFS staging', () => {
  it('writes a complete backup to an OPFS temp file and replies with its metadata', async () => {
    const reply = await send({
      id: 'complete-opfs',
      kind: 'buildCompleteBackupZipToOpfsTmp',
      snapshot,
      filterSpecies: 'Rabbit',
    });

    expect(reply.message.ok).toBe(true);
    if (!reply.message.ok) throw new Error('expected an ok reply');
    expect(reply.message.result).toEqual({
      opfsTempFileName: 'archive-staged.zip',
      byteSize: 4242,
      photoCount: 2,
      animalCount: 3,
      binderCount: 1,
      totalImageBinaryBytes: 4096,
    });
    expect(reply.transfer).toEqual([]);
    expect(opfs.writeTempOpfsFileStreamed).toHaveBeenCalledWith(
      'archive',
      'zip',
      expect.any(Function),
      { keepActiveAfterWrite: true }
    );
  });

  it('writes a photos-only archive to an OPFS temp file', async () => {
    const reply = await send({
      id: 'photos-opfs',
      kind: 'buildPhotosOnlyZipToOpfsTmp',
      snapshot,
    });

    expect(reply.message.ok).toBe(true);
    expect(opfs.writeTempOpfsFileStreamed).toHaveBeenCalledWith(
      'photos-archive',
      'zip',
      expect.any(Function),
      { keepActiveAfterWrite: true }
    );
  });

  it('falls back to an in-memory stream when the temp writer returns null', async () => {
    opfs.writeTempOpfsFileStreamed.mockResolvedValueOnce(null);
    const reply = await send({
      id: 'photos-opfs-null',
      kind: 'buildPhotosOnlyZipToOpfsTmp',
      snapshot,
    });

    expect(reply.message.ok).toBe(true);
    if (!reply.message.ok) throw new Error('expected an ok reply');
    const result = reply.message.result as { opfsTempFileName: string | null; bytes: Uint8Array };
    expect(result.opfsTempFileName).toBeNull();
    expect(result.bytes.byteLength).toBeGreaterThan(0);
    expect(reply.transfer).toEqual([result.bytes.buffer]);
  });
});
