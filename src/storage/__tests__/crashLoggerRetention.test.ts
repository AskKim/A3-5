/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the crash log stays small and honest when the phone runs out of
 * storage, and that old entries really do fall out of the window.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Diagnostic ring-buffer retention (`src/storage/__tests__/crashLoggerRetention.test.ts`).
 *
 * `writeRingBufferSync` is the synchronous safety net that survives a tab kill, so its two pressure
 * paths matter more than its happy path: a failed write must trim the buffer to the single newest
 * entry rather than lose the crash, and a storage that refuses everything must hand the entry to
 * the session trace instead. The retention prune is checked with a moved clock rather than by
 * rewriting timestamps, so it exercises the same cutoff the app uses.
 *
 * The IndexedDB half of the prune — the `timestampMs` index cursor that deletes expired rows and
 * then holds the 500-entry cap from the newest end — is asserted against `fake-indexeddb`, stubbed
 * only inside its own test so the localStorage-only cases above keep the storage they were written
 * for. Seeding the store directly keeps the assertion on the prune itself rather than on the
 * write path that filled it.
 */

import { IDBKeyRange as FakeIdbKeyRange, indexedDB as fakeIndexedDb } from 'fake-indexeddb';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  clearAllDiagnosticLogs,
  listDiagnosticLogs,
  logDiagnosticEvent,
  pruneExpiredDiagnosticLogs,
  type DiagnosticLogEntry,
} from '../crashLogger';

const RING_KEY = 'pedigree_crash_ring_v1';
const EMERGENCY_KEY = 'pedigree_emergency_trace_v1';
const LOG_IDB_NAME = 'pedigree_diagnostics_v1';
const LOG_STORE_NAME = 'diagnostic_logs';

class MemoryStorage implements Storage {
  readonly entries = new Map<string, string>();
  setCalls = 0;

  get length(): number {
    return this.entries.size;
  }

  clear(): void {
    this.entries.clear();
  }

  getItem(key: string): string | null {
    return this.entries.has(key) ? this.entries.get(key)! : null;
  }

  key(index: number): string | null {
    return [...this.entries.keys()][index] ?? null;
  }

  removeItem(key: string): void {
    this.entries.delete(key);
  }

  setItem(key: string, value: string): void {
    this.setCalls += 1;
    this.entries.set(key, String(value));
  }
}

function readRing(storage: Storage): DiagnosticLogEntry[] {
  const raw = storage.getItem(RING_KEY);
  return raw ? (JSON.parse(raw) as DiagnosticLogEntry[]) : [];
}

/** Opens the verbose diagnostics store against the factory stubbed by the calling test. */
function openDiagnosticLogsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(LOG_IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(LOG_STORE_NAME)) {
        const store = db.createObjectStore(LOG_STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestampMs', 'timestampMs', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function seedStoredEntries(db: IDBDatabase, entries: DiagnosticLogEntry[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOG_STORE_NAME, 'readwrite');
    const store = tx.objectStore(LOG_STORE_NAME);
    for (const entry of entries) store.put(entry);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

function readStoredEntries(db: IDBDatabase): Promise<DiagnosticLogEntry[]> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LOG_STORE_NAME, 'readonly');
    const request = tx.objectStore(LOG_STORE_NAME).getAll();
    request.onsuccess = () => resolve(request.result as DiagnosticLogEntry[]);
    request.onerror = () => reject(request.error);
  });
}

describe('crashLogger ring buffer retention', () => {
  beforeEach(() => {
    vi.unstubAllGlobals();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('keeps the newest 60 entries and evicts the oldest', () => {
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);

    for (let index = 0; index < 65; index += 1) {
      logDiagnosticEvent({
        level: 'error',
        category: 'runtime',
        message: `boom ${index}`,
      });
    }

    const ring = readRing(storage);
    expect(ring).toHaveLength(60);
    expect(ring[0].message).toBe('boom 5');
    expect(ring[59].message).toBe('boom 64');
  });

  it('trims to the single newest entry when the ring write hits storage pressure', () => {
    const storage = new MemoryStorage();
    const write = storage.setItem.bind(storage);
    let attempts = 0;
    storage.setItem = (key: string, value: string): void => {
      attempts += 1;
      if (attempts === 1) {
        throw new DOMException('quota exhausted', 'QuotaExceededError');
      }
      write(key, value);
    };
    vi.stubGlobal('localStorage', storage);

    expect(
      logDiagnosticEvent({ level: 'fatal', category: 'runtime', message: 'kept under pressure' })
    ).not.toBeNull();

    const ring = readRing(storage);
    expect(ring).toHaveLength(1);
    expect(ring[0].message).toBe('kept under pressure');
    // One refused write, then the trimmed retry that succeeded.
    expect(attempts).toBe(2);
  });

  it('falls back to the emergency session trace when local storage refuses every write', () => {
    const storage = new MemoryStorage();
    storage.setItem = (): void => {
      throw new DOMException('storage disabled', 'SecurityError');
    };
    const session = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('sessionStorage', session);

    logDiagnosticEvent({ level: 'fatal', category: 'runtime', message: 'only the session saw this' });

    const trace = JSON.parse(session.getItem(EMERGENCY_KEY) ?? '[]') as DiagnosticLogEntry[];
    expect(trace).toHaveLength(1);
    expect(trace[0].message).toBe('only the session saw this');
    expect(trace[0].level).toBe('fatal');
    // The ring never accepted anything, so nothing stale is left behind.
    expect(storage.getItem(RING_KEY)).toBeNull();
  });

  it('drops an entry older than the window on the next write, without waiting for a prune', () => {
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);

    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-01T00:00:00.000Z'));
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'stale entry' });
    expect(readRing(storage)).toHaveLength(1);

    vi.setSystemTime(new Date('2026-11-10T00:00:00.000Z'));
    logDiagnosticEvent({ level: 'error', category: 'runtime', message: 'fresh entry' });

    expect(readRing(storage).map((entry) => entry.message)).toEqual(['fresh entry']);
  });

  it('prunes a ring that already holds an expired entry and keeps the fresh one', async () => {
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);

    const now = Date.now();
    const makeEntry = (id: string, message: string, timestampMs: number): DiagnosticLogEntry => ({
      id,
      timestampIso: new Date(timestampMs).toISOString(),
      timestampMs,
      sessionId: 'sess-prune',
      level: 'error',
      category: 'runtime',
      route: 'home',
      message,
    });
    storage.setItem(
      RING_KEY,
      JSON.stringify([
        makeEntry('stale', 'stale entry', now - 10 * 86_400_000),
        makeEntry('fresh', 'fresh entry', now),
      ])
    );

    await pruneExpiredDiagnosticLogs();

    expect(readRing(storage).map((entry) => entry.message)).toEqual(['fresh entry']);
    const listed = await listDiagnosticLogs();
    expect(listed.map((entry) => entry.message)).toEqual(['fresh entry']);
  });

  it('keeps verbose debug samples out of the persisted ring and caps them in memory', async () => {
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);
    await clearAllDiagnosticLogs();

    for (let index = 0; index < 35; index += 1) {
      logDiagnosticEvent({ level: 'debug', category: 'memory', message: `sample ${index}` });
    }

    // No ring write at all: the verbose heartbeat must not take a persisted error slot.
    expect(storage.getItem(RING_KEY)).toBeNull();

    const listed = await listDiagnosticLogs();
    expect(listed).toHaveLength(30);
    const messages = listed.map((entry) => entry.message);
    expect(messages).toContain('sample 34');
    expect(messages).not.toContain('sample 4');
  });

  it('prunes expired IndexedDB rows and holds the 500-entry cap from the newest end', async () => {
    vi.stubGlobal('indexedDB', fakeIndexedDb);
    vi.stubGlobal('IDBKeyRange', FakeIdbKeyRange);
    const storage = new MemoryStorage();
    vi.stubGlobal('localStorage', storage);

    const now = Date.now();
    const makeEntry = (id: string, timestampMs: number): DiagnosticLogEntry => ({
      id,
      timestampIso: new Date(timestampMs).toISOString(),
      timestampMs,
      sessionId: 'sess-idb-prune',
      level: 'error',
      category: 'runtime',
      route: 'home',
      message: id,
    });
    // Three rows past the seven-day window, then 505 inside it: together they overshoot the cap.
    const expired = Array.from({ length: 3 }, (_, index) =>
      makeEntry(`expired-${index}`, now - 8 * 86_400_000 + index)
    );
    const fresh = Array.from({ length: 505 }, (_, index) =>
      makeEntry(`fresh-${index}`, now - 1_000 + index)
    );

    const db = await openDiagnosticLogsDb();
    await seedStoredEntries(db, [...expired, ...fresh]);
    expect(await readStoredEntries(db)).toHaveLength(508);

    await pruneExpiredDiagnosticLogs();

    const survivors = await readStoredEntries(db);
    db.close();

    const ids = new Set(survivors.map((entry) => entry.id));
    // The cursor deletes the expired head first, then counts the remainder from the newest end.
    expect(survivors).toHaveLength(500);
    expect([...ids].filter((id) => id.startsWith('expired-'))).toEqual([]);
    expect(ids.has('fresh-4')).toBe(false);
    expect(ids.has('fresh-5')).toBe(true);
    expect(ids.has('fresh-504')).toBe(true);
  });
});
