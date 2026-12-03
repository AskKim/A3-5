// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves a save still lands in the database when the sync outbox cannot
 * commit, while the in-memory queue stays empty and the user is told the outbox failed.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Outbox failure honesty at the store (`src/hooks/__tests__/outboxFailureHonesty.test.tsx`).
 *
 * `recordOutboxOps` mirrors the durable outbox in state. When `queueSyncOperations` reports
 * `ok: false` the mirror must not grow and the failure must reach the user through
 * `reportPersistenceFailure`; the primary snapshot write is independent and must still succeed.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { buildFullPredefinedSampleSnapshot } from '../../domain/sampleData';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import {
  getActiveAsyncErrorToasts,
  resetAsyncErrorToastsForTests,
} from '../../storage/crashLogger';
import { createInMemoryOpfsMock } from '../../storage/__tests__/support/inMemoryOpfs';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const queueSyncOperations = vi.hoisted(() => vi.fn());

vi.mock('../../storage/localSyncChannels', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/localSyncChannels')>();
  return { ...actual, queueSyncOperations };
});

afterEach(() => {
  cleanup();
  setOpfsRootResolverForTest(null);
  queueSyncOperations.mockReset();
  resetAsyncErrorToastsForTests();
});

function renderStore() {
  const adapter = createMemoryStorageAdapter(buildFullPredefinedSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  return { adapter, view };
}

describe('outbox failure honesty', () => {
  it('keeps the queue empty and surfaces the failure while the save still lands', async () => {
    queueSyncOperations.mockResolvedValue({
      ok: false,
      writtenOps: [],
      error: new Error('outbox blocked'),
    });

    const { view } = renderStore();
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });

    const base = view.result.current.snapshot!.animals[0];
    await act(async () => {
      await view.result.current.saveAnimal({
        ...base,
        id: 'outbox-honesty-1',
        name: 'Outbox Honesty Doe',
      } as Animal);
    });

    // The durable save is independent of the outbox, so the record is there.
    expect(
      view.result.current.snapshot!.animals.some((a) => a.id === 'outbox-honesty-1')
    ).toBe(true);
    // But nothing claims the outbox accepted it, and the failure is its own visible notice
    // (the save's success message would otherwise clear the error banner).
    expect(queueSyncOperations).toHaveBeenCalled();
    expect(view.result.current.syncOperations).toHaveLength(0);
    expect(
      getActiveAsyncErrorToasts().some((toast) => toast.title === 'Sync queue write failed')
    ).toBe(true);
  });
});
