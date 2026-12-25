// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves the crash log's size limit still holds when the app is never
 * restarted.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * In-session retention pruning (`src/storage/__tests__/crashLoggerWritePruning.test.ts`).
 *
 * The 500-entry cap and the 3/7/14-day window used to be enforced only at boot
 * (`installGlobalCrashHandlers`) and on a settings change (`updateDiagnosticConfig`). An app left
 * open for days therefore kept appending to the verbose store with nothing pruning it. These tests
 * seed that store directly and then just keep logging, so the only thing that can trim it is the
 * write counter in `scheduleRetentionPrune`.
 *
 * `updateDiagnosticConfig` is deliberately not used here: it prunes on its own and would hide a
 * missing in-session prune.
 */

import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DiagnosticLogEntry } from '../../domain/supportBundle';
import { clearAllDiagnosticLogs, logDiagnosticEvent } from '../crashLogger';

const DB_NAME = 'pedigree_diagnostics_v1';
const STORE_NAME = 'diagnostic_logs';
/** Kept in step with `RETENTION_PRUNE_EVERY_N_WRITES` in `src/storage/crashLogger.ts`. */
const WRITES_BETWEEN_PRUNES = 25;
const DAY_MS = 86_400_000;

function openLogsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('timestampMs', 'timestampMs', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function storedEntry(id: string, message: string, timestampMs: number): DiagnosticLogEntry {
  return {
    id,
    timestampIso: new Date(timestampMs).toISOString(),
    timestampMs,
    sessionId: 'sess-seeded',
    level: 'error',
    category: 'runtime',
    route: 'home',
    message,
  };
}

async function seedStore(entries: DiagnosticLogEntry[]): Promise<void> {
  const db = await openLogsDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      for (const entry of entries) store.put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

async function readStoredIds(): Promise<string[]> {
  const db = await openLogsDb();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAllKeys();
      req.onsuccess = () => resolve((req.result as IDBValidKey[]).map(String));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

async function readStoredMessages(): Promise<string[]> {
  const db = await openLogsDb();
  try {
    return await new Promise<string[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () =>
        resolve((req.result as DiagnosticLogEntry[]).map((entry) => entry.message));
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

/** Logs one entry and waits until its IndexedDB write is readable. */
async function logAndSettle(message: string): Promise<void> {
  logDiagnosticEvent({ level: 'error', category: 'runtime', message });
  await vi.waitFor(
    async () => {
      expect(await readStoredMessages()).toContain(message);
    },
    { timeout: 3_000 }
  );
}

async function logWrites(count: number, prefix: string): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    await logAndSettle(`${prefix} ${index}`);
  }
}

beforeEach(async () => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  await clearAllDiagnosticLogs();
});

describe('crashLogger in-session retention pruning', () => {
  it('prunes the IndexedDB store back to the 500-entry cap while the app stays open', async () => {
    const now = Date.parse('2026-12-13T06:00:00.000Z');
    let clock = now;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1));
    try {
      const seeded = Array.from({ length: 520 }, (_, index) =>
        storedEntry(`seed-${index}`, `seeded ${index}`, now - (520 - index) * 1000)
      );
      await seedStore(seeded);
      expect(await readStoredIds()).toHaveLength(520);

      await logWrites(WRITES_BETWEEN_PRUNES, 'in-session');
      await vi.waitFor(
        async () => expect((await readStoredIds()).length).toBeLessThanOrEqual(500),
        { timeout: 5_000 }
      );

      const remaining = await readStoredIds();
      expect(remaining).toHaveLength(500);
      // 520 seeded + 25 new = 545, so the 45 oldest seeded entries go and the new writes stay.
      const keptSeeds = remaining.filter((id) => id.startsWith('seed-'));
      expect(keptSeeds).toHaveLength(520 - 45);
      expect(remaining).not.toContain('seed-0');
      expect(remaining).not.toContain('seed-44');
      expect(remaining).toContain('seed-45');
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('drops entries older than the retention window without waiting for a restart', async () => {
    const now = Date.parse('2026-12-13T06:00:00.000Z');
    let clock = now;
    const nowSpy = vi.spyOn(Date, 'now').mockImplementation(() => (clock += 1));
    try {
      await seedStore([
        storedEntry('expired', 'older than the window', now - 30 * DAY_MS),
        storedEntry('recent', 'inside the window', now - 60_000),
      ]);

      await logWrites(WRITES_BETWEEN_PRUNES, 'after-expiry');
      await vi.waitFor(
        async () => expect(await readStoredIds()).not.toContain('expired'),
        { timeout: 5_000 }
      );

      const remaining = await readStoredIds();
      expect(remaining).toContain('recent');
      expect(remaining).toHaveLength(WRITES_BETWEEN_PRUNES + 1);
    } finally {
      nowSpy.mockRestore();
    }
  });
});
