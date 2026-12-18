/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: the sync channels must answer plainly when the browser has no local database —
 * "no checkpoint", "no operations", "nothing to clear" — and must not throw when asked to store an
 * empty list. A sync that cannot reach storage says so, and never pretends a delta was saved. A read
 * that fails reports the failure once and falls back to empty, and a conflict log over its cap keeps
 * only the newest rows.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Rows S7 and S7b of `workorder-coverage-repo-sweep-3`. S7 covers the "no local database" guard set
 * (161, 202, 232, 254, 293, 357) and the empty-list short circuits in the conflict writers. S7b adds
 * the read-failure half: a fake request that fires `onerror` and a transaction that aborts, reported
 * once for the checkpoint reader, plus the same pair for the operations and conflicts lists, and a
 * seeded review store over `MAX_SYNC_CONFLICT_ENTRIES` so the read cap prunes the oldest rows.
 */

import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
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
import type { SyncConflictEntry } from '../../domain/syncOutbox';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const diagnostic = vi.mocked(logDiagnosticEvent);

type StoreName = 'sync_outbox' | 'sync_conflicts' | 'sync_checkpoints';
type ReadFault = 'request-error' | 'abort' | 'both' | 'transaction-error';

interface FakeRequest {
  result: unknown;
  error: unknown;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface FakeObjectStore {
  get: () => FakeRequest;
  openCursor: () => FakeRequest;
}

interface FakeTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: unknown;
  objectStore: (name: StoreName) => FakeObjectStore;
}

function createFakeIndexedDb(faults: Partial<Record<StoreName, ReadFault>>) {
  const failure = new Error('the sync read failed');

  function makeRequest(): FakeRequest {
    return { result: undefined, error: null, onsuccess: null, onerror: null };
  }

  function failRead(req: FakeRequest, tx: FakeTransaction, fault: ReadFault): void {
    queueMicrotask(() => {
      if (fault !== 'abort' && fault !== 'transaction-error') {
        req.error = failure;
        req.onerror?.();
      }
      if (fault === 'abort' || fault === 'both') {
        tx.error = failure;
        tx.onabort?.();
      }
      if (fault === 'transaction-error') {
        tx.error = failure;
        tx.onerror?.();
      }
    });
  }

  function makeStore(name: StoreName, tx: FakeTransaction): FakeObjectStore {
    const fault = faults[name];
    const makeRequestFor = (result: unknown) => {
      const req = makeRequest();
      if (fault) {
        failRead(req, tx, fault);
        return req;
      }
      queueMicrotask(() => {
        req.result = result;
        req.onsuccess?.();
      });
      return req;
    };
    return {
      get: () => makeRequestFor(undefined),
      openCursor: () => makeRequestFor(null),
    };
  }

  const database = {
    close() {},
    transaction: (name: StoreName): FakeTransaction => {
      const tx: FakeTransaction = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        objectStore: (storeName: StoreName) => makeStore(storeName, tx),
      };
      void name;
      return tx;
    },
  };

  return {
    indexedDb: {
      open: (): FakeRequest => {
        const req = makeRequest();
        queueMicrotask(() => {
          req.result = database;
          req.onsuccess?.();
        });
        return req;
      },
    },
  };
}

function checkpointReports() {
  return diagnostic.mock.calls.filter(([params]) => params.message.startsWith('Sync checkpoint'));
}

function conflictEntry(index: number): SyncConflictEntry {
  const stamp = new Date(Date.UTC(2026, 0, 1, 0, index)).toISOString();
  return {
    conflict_id: `conflict-${String(index).padStart(3, '0')}`,
    entity_type: 'animal',
    entity_uuid: `animal-${index}`,
    entity_label: `Maple ${index}`,
    field_name: 'weightGrams',
    winning_value: index,
    winning_device_id: 'device-a',
    winning_timestamp: stamp,
    losing_value: index - 1,
    losing_device_id: 'device-b',
    losing_timestamp: stamp,
    detected_at: stamp,
    resolved: false,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  diagnostic.mockClear();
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

describe('a sync read that fails', () => {
  it('reports a checkpoint read once when the request errors and the transaction aborts', async () => {
    const fake = createFakeIndexedDb({ sync_checkpoints: 'both' });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0]).toMatchObject({
      level: 'warn',
      category: 'storage',
      message: 'Sync checkpoint could not be read; resuming from a fresh delta position',
    });
  });

  it('reports a checkpoint transaction abort once when only the abort arrives', async () => {
    const fake = createFakeIndexedDb({ sync_checkpoints: 'abort' });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0].message).toBe(
      'Sync checkpoint transaction aborted; resuming from a fresh delta position'
    );
  });

  it('reports a checkpoint transaction error once without an abort', async () => {
    const fake = createFakeIndexedDb({ sync_checkpoints: 'transaction-error' });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0].message).toBe(
      'Sync checkpoint could not be read; resuming from a fresh delta position'
    );
  });

  it('returns no operations when the outbox request errors and the transaction aborts', async () => {
    const fake = createFakeIndexedDb({ sync_outbox: 'both' });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadAllSyncOperationsFromIdb()).resolves.toEqual([]);
  });

  it('returns no conflicts when the review-list request errors and the transaction aborts', async () => {
    const fake = createFakeIndexedDb({ sync_conflicts: 'both' });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadAllSyncConflictsFromIdb()).resolves.toEqual([]);
  });
});

describe('a conflict review log over its cap', () => {
  it('drops the oldest rows and returns the newest 200 from a seeded store of 202 conflicts', async () => {
    await clearAllSyncStateInIdb();
    const rows: SyncConflictEntry[] = Array.from({ length: 201 }, (_, index) =>
      conflictEntry(index + 1)
    );
    rows.push({
      ...conflictEntry(202),
      detected_at: '2025-12-31T23:59:59.000Z',
    });
    await appendSyncConflictsToIdb(rows, { maxEntries: 1000 });

    const review = await loadAllSyncConflictsFromIdb();

    expect(review).toHaveLength(200);
    expect(review[0].conflict_id).toBe('conflict-201');
    expect(review[199].conflict_id).toBe('conflict-002');
    expect(review.some((row) => row.conflict_id === 'conflict-001')).toBe(false);
    expect(review.some((row) => row.conflict_id === 'conflict-202')).toBe(false);
  });
});
