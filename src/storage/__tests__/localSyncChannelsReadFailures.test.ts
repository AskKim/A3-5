/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: what sync says when a read of the local sync log FAILS. A failed read is not
 * "no checkpoint" — the keeper is told once, in plain words, and the app carries on instead of
 * silently re-sending or skipping a delta. The conflict review log also keeps only its newest rows
 * once a device has been syncing for months.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Row S7b of `workorder-coverage-repo-sweep-3`, the read-failure half of `localSyncChannels.ts`.
 * Row S7 (`localSyncChannelsArms.test.ts`) covered the "no local database" guards; this file covers
 * the three readers' failure pair — `req.onerror` and `tx.onabort` can both fire for one read, and
 * `loadSyncCheckpointFromIdb` must report that once, not twice — plus the conflict ring that prunes
 * its oldest row when the store already holds more rows than `maxEntries`.
 *
 * The fake sits at the `indexedDB` edge: a hand-written factory whose request and transaction can be
 * made to fail per store, and whose cursor walks a real in-memory map so the prune is checked by
 * reading the surviving rows back through the same module. No mock of the module under test.
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
import {
  appendSyncConflictsToIdb,
  loadAllSyncConflictsFromIdb,
  loadAllSyncOperationsFromIdb,
  loadSyncCheckpointFromIdb,
} from '../localSyncChannels';
import type { SyncConflictEntry } from '../../domain/syncOutbox';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const diagnostic = vi.mocked(logDiagnosticEvent);

type StoreName = 'sync_outbox' | 'sync_conflicts' | 'sync_checkpoints';
/** Which side of one read fails: the request, the transaction, or both (the real browser pair). */
type FaultKind = 'request-error' | 'abort' | 'both';

interface FakeRequest {
  result: unknown;
  error: unknown;
  onsuccess: (() => void) | null;
  onerror: (() => void) | null;
}

interface FakeTransaction {
  oncomplete: (() => void) | null;
  onerror: (() => void) | null;
  onabort: (() => void) | null;
  error: unknown;
  addEventListener: () => void;
  objectStore: (name: string) => FakeObjectStore;
}

interface FakeObjectStore {
  get: (key: string) => FakeRequest;
  openCursor: () => FakeRequest;
  put: (row: Record<string, unknown>) => void;
  delete: (key: string) => void;
  clear: () => void;
}

const KEY_PATHS: Record<StoreName, string> = {
  sync_outbox: 'op_id',
  sync_conflicts: 'conflict_id',
  sync_checkpoints: 'taskId',
};

/**
 * A sync database stand-in. Every read answers on a microtask, the way a real request does; a fault
 * for a store makes its next request call `onerror`, then its transaction `onabort` when the fault is
 * `both`, which is the pair the checkpoint reader has to report once.
 */
function createFakeSyncIndexedDb(
  seed: Partial<Record<StoreName, Record<string, unknown>[]>> = {}
) {
  const stores = new Map<string, Map<string, Record<string, unknown>>>();
  for (const [name, rows] of Object.entries(seed)) {
    const keyPath = KEY_PATHS[name as StoreName];
    const map = new Map<string, Record<string, unknown>>();
    for (const row of rows ?? []) map.set(String(row[keyPath]), { ...row });
    stores.set(name, map);
  }

  const faults = new Map<string, FaultKind>();
  const failure = new Error('the sync read failed');
  let openFailure: Error | null = null;

  function storeMap(name: string): Map<string, Record<string, unknown>> {
    const existing = stores.get(name);
    if (existing) return existing;
    const created = new Map<string, Record<string, unknown>>();
    stores.set(name, created);
    return created;
  }

  function failRead(req: FakeRequest, tx: FakeTransaction, kind: FaultKind): void {
    queueMicrotask(() => {
      if (kind !== 'abort') {
        req.error = failure;
        req.onerror?.();
      }
      if (kind !== 'request-error') {
        tx.error = failure;
        tx.onabort?.();
      }
    });
  }

  function makeStore(name: string, tx: FakeTransaction): FakeObjectStore {
    const map = storeMap(name);
    const keyPath = KEY_PATHS[name as StoreName] ?? 'key';
    const fault = faults.get(name);
    const complete = () => queueMicrotask(() => tx.oncomplete?.());

    return {
      get(key: string) {
        const req: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null };
        if (fault) {
          failRead(req, tx, fault);
          return req;
        }
        queueMicrotask(() => {
          req.result = map.get(String(key));
          req.onsuccess?.();
          complete();
        });
        return req;
      },
      openCursor() {
        const req: FakeRequest = { result: null, error: null, onsuccess: null, onerror: null };
        if (fault) {
          failRead(req, tx, fault);
          return req;
        }
        const values = Array.from(map.values());
        let index = 0;
        const step = () => {
          queueMicrotask(() => {
            const value = values[index];
            index += 1;
            if (value) {
              req.result = { value, continue: step };
              req.onsuccess?.();
              return;
            }
            req.result = null;
            req.onsuccess?.();
            // A cursor still open keeps the transaction alive in a real browser; complete after the
            // last step, so the deletes the walk issues land inside the same transaction.
            complete();
          });
        };
        step();
        return req;
      },
      put(row: Record<string, unknown>) {
        map.set(String(row[keyPath]), { ...row });
      },
      delete(key: string) {
        map.delete(String(key));
      },
      clear() {
        map.clear();
      },
    };
  }

  const database = {
    objectStoreNames: { contains: (name: string) => stores.has(name) },
    onversionchange: null as unknown,
    close() {},
    transaction: (nameOrNames: string | string[]): FakeTransaction => {
      const names = Array.isArray(nameOrNames) ? nameOrNames : [nameOrNames];
      const tx: FakeTransaction = {
        oncomplete: null,
        onerror: null,
        onabort: null,
        error: null,
        addEventListener: () => {},
        objectStore: (name: string) => {
          void names;
          return makeStore(name, tx);
        },
      };
      return tx;
    },
  };

  return {
    faults,
    indexedDb: {
      open: (): FakeRequest => {
        const req: FakeRequest = { result: undefined, error: null, onsuccess: null, onerror: null };
        queueMicrotask(() => {
          if (openFailure) {
            req.error = openFailure;
            req.onerror?.();
            return;
          }
          req.result = database;
          req.onsuccess?.();
        });
        return req;
      },
    },
    failOpen(error: Error | null) {
      openFailure = error;
    },
    rows(name: StoreName): Record<string, unknown>[] {
      return Array.from(storeMap(name).values());
    },
  };
}

function checkpointReports() {
  return diagnostic.mock.calls.filter(([params]) => params.message.startsWith('Sync checkpoint'));
}

function conflictRow(id: string, detectedAt: string): SyncConflictEntry {
  return {
    conflict_id: id,
    entity_type: 'animal',
    entity_uuid: `animal-${id}`,
    entity_label: `Animal ${id}`,
    field_name: 'tag',
    winning_value: `win-${id}`,
    winning_device_id: 'dev-a',
    winning_timestamp: detectedAt,
    losing_value: `lose-${id}`,
    losing_device_id: 'dev-b',
    losing_timestamp: detectedAt,
    detected_at: detectedAt,
    resolved: false,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  diagnostic.mockClear();
});

describe('a checkpoint read that fails', () => {
  it('reports one warning when the request errors and the transaction aborts for the same read', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.faults.set('sync_checkpoints', 'both');
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0].message).toBe(
      'Sync checkpoint could not be read; resuming from a fresh delta position'
    );
    expect(reports[0][0].level).toBe('warn');
    expect(reports[0][0].category).toBe('storage');
  });

  it('names the aborted transaction when only the abort arrives', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.faults.set('sync_checkpoints', 'abort');
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0].message).toBe(
      'Sync checkpoint transaction aborted; resuming from a fresh delta position'
    );
  });

  it('reports a store it could not open once and answers with no checkpoint', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.failOpen(new Error('the sync database is blocked'));
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadSyncCheckpointFromIdb('task-1')).resolves.toBeNull();

    const reports = checkpointReports();
    expect(reports).toHaveLength(1);
    expect(reports[0][0].message).toBe('Sync checkpoint store could not be opened');
  });
});

describe('the outbox and review-log reads that fail', () => {
  it('answers with no operations when the outbox read fails on both sides', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.faults.set('sync_outbox', 'both');
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadAllSyncOperationsFromIdb()).resolves.toEqual([]);
  });

  it('answers with no operations when only the request errors', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.faults.set('sync_outbox', 'request-error');
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadAllSyncOperationsFromIdb()).resolves.toEqual([]);
  });

  it('answers with no conflicts when the review-log read fails on both sides', async () => {
    const fake = createFakeSyncIndexedDb();
    fake.faults.set('sync_conflicts', 'both');
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await expect(loadAllSyncConflictsFromIdb()).resolves.toEqual([]);
  });
});

describe('a review log already over its cap', () => {
  it('drops the oldest conflicts and keeps the newest window, newest first', async () => {
    const older = [
      conflictRow('c-01', '2026-01-01T00:00:00.000Z'),
      conflictRow('c-02', '2026-01-02T00:00:00.000Z'),
      conflictRow('c-03', '2026-01-03T00:00:00.000Z'),
      conflictRow('c-04', '2026-01-04T00:00:00.000Z'),
      conflictRow('c-05', '2026-01-05T00:00:00.000Z'),
    ];
    const fake = createFakeSyncIndexedDb({
      sync_conflicts: older.map((row) => ({ ...row })),
    });
    vi.stubGlobal('indexedDB', fake.indexedDb);

    await appendSyncConflictsToIdb(
      [conflictRow('c-06', '2026-01-06T00:00:00.000Z'), conflictRow('c-07', '2026-01-07T00:00:00.000Z')],
      { maxEntries: 3 }
    );

    const surviving = fake
      .rows('sync_conflicts')
      .map((row) => String(row.conflict_id))
      .sort();
    expect(surviving).toEqual(['c-05', 'c-06', 'c-07']);

    // The keeper's review list is what proves the prune: the four oldest rows are gone, and the
    // three that remain come back newest first.
    const review = await loadAllSyncConflictsFromIdb();
    expect(review.map((row) => row.conflict_id)).toEqual(['c-07', 'c-06', 'c-05']);
  });
});
