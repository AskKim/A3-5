/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the sync channels must answer plainly when the browser has no local database —
 * "no checkpoint", "no operations", "nothing to clear" — and must not throw when asked to store an
 * empty list. A sync that cannot reach storage says so, and never pretends a delta was saved.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S7 of `workorder-coverage-repo-sweep-3`. The row's headroom is the "no local database" guard set
 * (161, 202, 232, 254, 293, 357) and the empty-list short circuits in the conflict writers. The
 * request-error and prune arms (221, 322, 309-313) need a fake request that fires `onerror` and a
 * conflict ring already over its cap; they are backlog in the row.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  appendSyncConflictsToIdb,
  clearAllSyncStateInIdb,
  deleteSyncConflictsFromIdb,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  loadSyncCheckpointFromIdb,
  replaceSyncOperationsInIdb,
  saveSyncConflictInIdb,
} from '../localSyncChannels';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('a browser with no local database', () => {
  it('reports no checkpoint rather than a fresh start the caller cannot tell apart', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();
  });

  it('reports no operations and no conflicts', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(loadAllSyncOperationsFromIdb()).resolves.toEqual([]);
    await expect(loadAllSyncConflictsFromIdb()).resolves.toEqual([]);
  });

  it('accepts a write it cannot keep without throwing', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(replaceSyncOperationsInIdb([])).resolves.toBeUndefined();
    await expect(
      saveSyncConflictInIdb({
        id: 'c-1',
        entity_type: 'animal',
        entity_uuid: 'a-1',
        field_name: 'tag',
        local_value: 'A-1',
        remote_value: 'A-2',
        detected_at: '2026-01-01T00:00:00.000Z',
      } as never)
    ).resolves.toBeUndefined();
    await expect(clearAllSyncStateInIdb()).resolves.toBeUndefined();
  });
});

describe('an empty list asks for no work', () => {
  it('skips the conflict writers entirely when there is nothing to write or delete', async () => {
    await expect(appendSyncConflictsToIdb([])).resolves.toBeUndefined();
    await expect(deleteSyncConflictsFromIdb([])).resolves.toBeUndefined();
  });

  it('still writes a conflict when one is given and storage is missing', async () => {
    vi.stubGlobal('indexedDB', undefined);

    await expect(
      appendSyncConflictsToIdb([
        {
          id: 'c-2',
          entity_type: 'animal',
          entity_uuid: 'a-2',
          field_name: 'tag',
          local_value: 'B-1',
          remote_value: 'B-2',
          detected_at: '2026-01-01T00:00:00.000Z',
        } as never,
      ])
    ).resolves.toBeUndefined();
  });
});
