/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: these are the promises the sync folder makes when the browser gives it nothing —
 * no localStorage for a device name, no local database for a saved folder handle — and the refusals it
 * makes when a delta file is too big to open.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S6 of `workorder-coverage-repo-sweep-3`. The row asked for a permission withdrawn mid-write, a
 * folder renamed outside the app and a zero-operation delta. The first two need a handle whose
 * permission state flips between calls and live during a write; they are backlog in the row. This file
 * reaches the zero-operation delta, the device id without localStorage, the exported-counter read with
 * no storage, the over-size refusal on both delta parsers, and the saved-handle read with no database.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildDeltaFilePayload,
  getExportedSyncCounter,
  getOrCreateLocalDeviceId,
  getPersistedBackupSyncStatus,
  loadNamedDirectoryHandleFromIdb,
  parseDeltaFileJson,
  parseDeltaFileTextAsync,
  queueSyncOperations,
} from '../localSyncFolderHandles';
import type { SyncOperation } from '../../domain/inputSanitization';

const op = (deviceId: string, opId: string): SyncOperation => ({
  op_id: opId,
  entity_type: 'animal',
  entity_uuid: 'a-1',
  device_id: deviceId,
  timestamp: '2026-01-01T00:00:00.000Z',
  logical_counter: 1,
  field_name: '__create__',
  new_value: { tag: 'A-1' },
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a browser that keeps nothing', () => {
  it('names the device for this visit only when localStorage is gone', () => {
    vi.stubGlobal('localStorage', undefined);

    const id = getOrCreateLocalDeviceId();

    expect(id).toMatch(/^dev-[0-9a-z]{1,8}$/i);
    expect(getOrCreateLocalDeviceId()).not.toBe(''); // a second call still answers
  });

  it('reports no exports yet when there is no place to count them', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(getExportedSyncCounter('dev-aaaa')).toBe(0);
  });

  it('reports an empty sync status rather than throwing with no local database', async () => {
    vi.stubGlobal('indexedDB', undefined);
    vi.stubGlobal('localStorage', undefined);

    const status = await getPersistedBackupSyncStatus();

    expect(status).toEqual({
      supported: false,
      configured: false,
      folderName: null,
      configuredAtIso: null,
      permissionState: 'unsupported',
      lastPushAtIso: null,
      lastPushFileName: null,
      lastPushError: null,
    });
  });

  it('answers with no handle when there is no local database', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(loadNamedDirectoryHandleFromIdb('backup-sync')).resolves.toBeNull();
  });
});

describe('a sync database open that answers without an error', () => {
  it('names a plain sync error when the open fails with nothing attached', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        const request: { error?: unknown; onerror?: () => void } = {};
        queueMicrotask(() => request.onerror?.());
        return request;
      },
    });

    const result = await queueSyncOperations([op('dev-a', 'one')]);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toBe('Sync IndexedDB error');
  });
});

describe('a delta with nothing in it', () => {
  it('builds a payload that carries no operations and no one else\'s work', () => {
    const payload = buildDeltaFilePayload('dev-me', []);

    expect(payload.format).toBe('pedigree-delta-v1');
    expect(payload.device_id).toBe('dev-me');
    expect(payload.operations).toEqual([]);

    const mixed = buildDeltaFilePayload('dev-me', [op('dev-me', 'one'), op('dev-other', 'two')]);
    expect(mixed.operations.map((o) => o.op_id)).toEqual(['one']);
  });

  it('refuses a delta file over the size limit, on both parsers', async () => {
    const huge = 'x'.repeat(50 * 1024 * 1024 + 64);

    expect(() => parseDeltaFileJson(huge)).toThrow(/over the 50 MB limit/i);
    await expect(parseDeltaFileTextAsync(huge)).rejects.toThrow(/over the 50 MB limit/i);
  });
});
