// @vitest-environment jsdom
/**
 * HALF-WRITE-NOTICE-1: the boot path consumes the pending action mark once.
 * Old state shows the exact line, new state stays quiet, and recovery clears the mark.
 */
import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { useWorkspaceStore } from '../useWorkspaceStore';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  beginPendingKeeperAction,
} from '../workspaceStore/pendingKeeperAction';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const views: Array<{ unmount: () => void }> = [];

beforeEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

afterEach(async () => {
  await act(async () => {
    for (const view of views.splice(0)) view.unmount();
  });
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
  vi.restoreAllMocks();
});

async function bootStore(adapter: ReturnType<typeof createMemoryStorageAdapter>) {
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  views.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  return view;
}

describe('HALF-WRITE-NOTICE-1 startup consumption', () => {
  it('shows the exact save line for a leftover mark with the old snapshot until dismissed', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snapshot);
    const adapter = createMemoryStorageAdapter(snapshot);

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBe(INTERRUPTED_ACTION_NOTICES.save);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).not.toBeNull();
    act(() => view.result.current.clearStatusMessage());
    await waitFor(() =>
      expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull()
    );
  });

  it('shows the exact backup line for a leftover backup mark and keeps it until dismissed', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('backup', null);
    const adapter = createMemoryStorageAdapter(snapshot);

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBe(INTERRUPTED_ACTION_NOTICES.backup);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).not.toBeNull();
  });

  it('stays quiet and removes the mark when the new snapshot is present', async () => {
    const oldSnapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', oldSnapshot);
    const adapter = createMemoryStorageAdapter(
      makeEmptySnapshot({ animals: [makeAnimal('a1'), makeAnimal('a2')] })
    );

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBeNull();
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('removes a corrupt mark and shows no line', async () => {
    window.localStorage.setItem(PENDING_KEEPER_ACTION_STORAGE_KEY, '{not json');
    const adapter = createMemoryStorageAdapter(makeEmptySnapshot());

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBeNull();
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('clears the mark on a recovered boot and shows no interrupted line', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snapshot);
    const adapter = createMemoryStorageAdapter(snapshot);
    vi.spyOn(adapter, 'initialize').mockRejectedValue(new Error('database is locked'));

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBeNull();
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('clears the mark on a wiped-storage boot and shows no interrupted line', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snapshot);
    const adapter = createMemoryStorageAdapter(snapshot);
    vi.spyOn(adapter, 'getWipedRecoveryContext').mockReturnValue({ detected: true } as never);

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBeNull();
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('gives the interrupted line priority over a normal landing notice', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('a1')] });
    beginPendingKeeperAction('save', snapshot);
    window.history.replaceState({}, '', '/?animalId=gone');
    const adapter = createMemoryStorageAdapter(snapshot);

    const view = await bootStore(adapter);

    expect(view.result.current.statusMessage).toBe(INTERRUPTED_ACTION_NOTICES.save);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).not.toBeNull();
  });
});
