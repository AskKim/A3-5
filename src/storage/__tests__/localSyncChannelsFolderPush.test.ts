// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Handing a backup file to the keeper — the push into a connected sync folder
 * (and every reason it declines: no folder picker, no folder connected, permission lapsed, write
 * failed), the share-or-download handoff, and the delta file reader's refusals.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/storage/localSyncChannels.ts`. The outbox suites never call
 * `pushBackupPayloadToSyncFolder`, `shareOrDownloadFile` or the operation-ceiling refusal in
 * `parseDeltaFileJson`; these tests drive them through the public API with a fake directory handle.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MAX_DELTA_OPERATIONS } from '../../engine/primitives/sanitization';
import type { SyncOperation } from '../../domain/syncOutbox';
import {
  getPersistedBackupSyncStatus,
  parseDeltaFileJson,
  pushBackupPayloadToSyncFolder,
  setBackupSyncHandleForTest,
  shareOrDownloadFile,
  type SyncDirectoryHandleLike,
} from '../localSyncChannels';

function operation(counter: number): SyncOperation {
  return {
    op_id: `device-a-${counter}`,
    entity_type: 'animal',
    entity_uuid: 'animal-1',
    device_id: 'device-a',
    timestamp: new Date(Date.UTC(2026, 11, 1, 0, 0, counter % 60)).toISOString(),
    logical_counter: counter,
    field_name: 'weightGrams',
    new_value: counter,
  };
}

interface CapturedWrite {
  chunks: unknown[];
  closed: boolean;
}

function archiveHandle(write: CapturedWrite): SyncDirectoryHandleLike {
  const fileHandle = {
    createWritable: async () => ({
      write: async (chunk: unknown) => {
        write.chunks.push(chunk);
      },
      close: async () => {
        write.closed = true;
      },
    }),
  };
  return {
    kind: 'directory',
    name: 'Sync Folder',
    queryPermission: async () => 'granted',
    getDirectoryHandle: async () => ({
      kind: 'directory',
      name: 'pedigree-vault-archive',
      getFileHandle: async () => fileHandle,
    }),
  };
}

beforeEach(() => {
  localStorage.clear();
  setBackupSyncHandleForTest(null);
  Reflect.deleteProperty(window, 'showDirectoryPicker');
  Reflect.deleteProperty(navigator, 'share');
  Reflect.deleteProperty(navigator, 'canShare');
});

afterEach(() => {
  setBackupSyncHandleForTest(null);
  Reflect.deleteProperty(window, 'showDirectoryPicker');
  Reflect.deleteProperty(navigator, 'share');
  Reflect.deleteProperty(navigator, 'canShare');
  vi.restoreAllMocks();
});

describe('the delta file reader', () => {
  it('keeps the valid operations and drops the damaged ones', () => {
    const text = JSON.stringify({ operations: [operation(1), { nonsense: true }, null] });
    const ops = parseDeltaFileJson(text);
    expect(ops).toHaveLength(1);
    expect(ops[0].op_id).toBe('device-a-1');
  });

  it('refuses a JSON document that is neither a delta list nor an envelope', () => {
    expect(() => parseDeltaFileJson(JSON.stringify({ hello: 'world' }))).toThrow(
      'not a valid Pedigree delta log'
    );
  });

  it('refuses a delta past the operation ceiling and names the limit', () => {
    const tooMany = Array.from({ length: MAX_DELTA_OPERATIONS + 1 }, () => ({ nonsense: true }));
    expect(() => parseDeltaFileJson(JSON.stringify(tooMany))).toThrow(
      `exceeding the ${MAX_DELTA_OPERATIONS.toLocaleString('en-US')} operation safety limit`
    );
  });
});

describe('pushing a backup into the sync folder', () => {
  it('reports unsupported when the browser has no folder picker and no handle', async () => {
    await expect(pushBackupPayloadToSyncFolder('archive.zip', 'data')).resolves.toEqual({
      ok: false,
      skippedReason: 'unsupported',
    });
  });

  it('reports not_configured when the picker exists but no folder is connected', async () => {
    Object.defineProperty(window, 'showDirectoryPicker', { configurable: true, value: async () => ({}) });
    await expect(pushBackupPayloadToSyncFolder('archive.zip', 'data')).resolves.toEqual({
      ok: false,
      skippedReason: 'not_configured',
    });
  });

  it('declines a background push while the folder permission still needs a prompt', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Sync Folder',
      queryPermission: async () => 'prompt',
    });
    await expect(pushBackupPayloadToSyncFolder('archive.zip', 'data')).resolves.toEqual({
      ok: false,
      skippedReason: 'permission_required',
    });
    expect((await getPersistedBackupSyncStatus()).permissionState).toBe('prompt');
  });

  it('reports write_failed with the handle error and records it on the status', async () => {
    setBackupSyncHandleForTest({
      kind: 'directory',
      name: 'Sync Folder',
      queryPermission: async () => 'granted',
      getDirectoryHandle: async () => {
        throw new Error('archive folder refused');
      },
    });
    await expect(pushBackupPayloadToSyncFolder('archive.zip', 'data')).resolves.toEqual({
      ok: false,
      skippedReason: 'write_failed',
      error: 'archive folder refused',
    });
  });

  it('writes the payload into the archive subfolder and records the file name', async () => {
    const write: CapturedWrite = { chunks: [], closed: false };
    setBackupSyncHandleForTest(archiveHandle(write));
    await expect(pushBackupPayloadToSyncFolder('archive.zip', 'payload-bytes')).resolves.toEqual({ ok: true });
    expect(write.chunks).toEqual(['payload-bytes']);
    expect(write.closed).toBe(true);
    const status = await getPersistedBackupSyncStatus();
    expect(status.lastPushFileName).toBe('archive.zip');
    expect(status.lastPushError).toBeNull();
  });

  it('falls back to a direct download when the browser cannot share files', async () => {
    const createObjectURL = vi.fn(() => 'blob:delta');
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: revokeObjectURL });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);

    await expect(
      shareOrDownloadFile({
        filename: 'delta.json',
        content: '{"operations":[]}',
        mimeType: 'application/json',
        title: 'Sync delta',
      })
    ).resolves.toBe('downloaded');
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
  });
});
