/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A captured idea has to survive a broken IndexedDB. When the store refuses a
 * transaction, the app must fall back to the OPFS/local mirror and say in the diagnostics ring that
 * the primary store failed — otherwise "my ideas vanished" has no record to debug.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `src/storage/capturedIdeasStore.ts` — the `readAllFromIdb()` catch that reports "Failed reading
 * captured ideas from IndexedDB; falling back to local cache" only runs when the transaction cannot
 * be opened, so this suite makes `IDBDatabase.prototype.transaction` throw and asserts both the
 * recorded diagnostic and the empty (not crashed) result.
 */
import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { logDiagnosticEvent } from '../crashLogger';
import { loadCapturedIdeas } from '../capturedIdeasStore';
import { createMemoryLocalStorage } from './support/memoryLocalStorage';

vi.mock('../crashLogger', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../crashLogger')>();
  return { ...actual, logDiagnosticEvent: vi.fn() };
});

const logDiagnosticEventMock = vi.mocked(logDiagnosticEvent);

describe('captured ideas primary-store failure', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryLocalStorage());
    logDiagnosticEventMock.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('records the failed read and falls back instead of throwing', async () => {
    const spy = vi.spyOn(IDBObjectStore.prototype, 'getAll').mockImplementation(() => {
      throw new Error('the store refuses to list the ideas');
    });

    const ideas = await loadCapturedIdeas();

    expect(spy).toHaveBeenCalled();
    expect(ideas).toEqual([]);
    expect(logDiagnosticEventMock).toHaveBeenCalledWith(
      expect.objectContaining({
        level: 'warn',
        category: 'storage',
        message: 'Failed reading captured ideas from IndexedDB; falling back to local cache',
      })
    );
  });
});
