// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * TAB-CLOSE-SAVE-TEST-GAP-1 (row 72): save-cut notice after a tab close.
 *
 * Real `useWorkspaceStore` on the memory adapter and the App status banner: a new animal save is cut
 * off before its write lands, the tab closes, the reopened app pins the save notice against the old
 * snapshot with no half row, and the notice clears after the save runs again and the animal lands.
 */

import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INTERRUPTED_ACTION_NOTICES } from '../../domain/interruptedActionNotice';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { createMemoryStorageAdapter } from '../../hooks/__tests__/support/memoryStorageAdapter';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  clearPendingKeeperAction,
} from '../../hooks/workspaceStore/pendingKeeperAction';
import { useWorkspaceStore } from '../../hooks/useWorkspaceStore';

const locksState = { held: new Set<string>() };

function installWebLocks() {
  const locks = {
    request: async (
      name: string,
      options: { ifAvailable?: boolean } | undefined,
      callback: (lock?: { name?: string } | null) => Promise<unknown>
    ) => {
      if (locksState.held.has(name)) {
        if (options?.ifAvailable) return callback(null);
        return new Promise(() => {});
      }
      locksState.held.add(name);
      try {
        return await callback({ name });
      } finally {
        locksState.held.delete(name);
      }
    },
  };
  Object.defineProperty(window.navigator, 'locks', {
    value: locks,
    configurable: true,
    writable: true,
  });
}

function closeTab() {
  window.sessionStorage.clear();
  locksState.held.clear();
}

function seedAdapter() {
  return createMemoryStorageAdapter(
    makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
      animals: [],
    })
  );
}

function newAnimalDraft() {
  return {
    ...makeAnimal('draft', {
      name: 'Notice Hazel',
      tattoo: 'NH-1',
      species: 'Rabbit',
      sex: 'Female',
    }),
    id: undefined,
  };
}

function Flow({
  adapter,
  useStore = useWorkspaceStore,
}: {
  adapter: ReturnType<typeof createMemoryStorageAdapter>;
  useStore?: typeof useWorkspaceStore;
}) {
  const store = useStore({ storageAdapter: adapter });
  if (store.isLoading || !store.snapshot) return <div>Loading</div>;
  return (
    <>
      {store.statusMessage && (
        <div role="status" aria-label="App notice">
          <span>{store.statusMessage}</span>
        </div>
      )}
      <div data-testid="herd">{store.snapshot.animals.map((animal) => animal.name).join(', ')}</div>
      <button type="button" onClick={() => void store.saveAnimal(newAnimalDraft())}>
        Save new animal
      </button>
    </>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
  locksState.held.clear();
  installWebLocks();
});

afterEach(async () => {
  cleanup();
  await clearPendingKeeperAction();
  window.localStorage.clear();
  window.sessionStorage.clear();
  locksState.held.clear();
  vi.restoreAllMocks();
});

describe('TAB-CLOSE-SAVE-TEST-GAP-1 save notice after a tab close', () => {
  it('pins the save notice after a cut-off animal save reload and clears it after the save lands', async () => {
    const adapter = seedAdapter();
    let blockWrite = true;
    const write = adapter.saveAnimal.bind(adapter);
    adapter.saveAnimal = async (animal) => {
      if (blockWrite) return new Promise<void>(() => {});
      return write(animal);
    };

    const first = render(<Flow adapter={adapter} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull());

    fireEvent.click(screen.getByRole('button', { name: 'Save new animal' }));
    await waitFor(() =>
      expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toContain(
        '"action":"save"'
      )
    );
    // The save is still in flight, so the herd has no animal and no half row.
    expect(screen.getByTestId('herd').textContent).toBe('');
    expect(adapter.read().animals).toHaveLength(0);

    // Reload: the tab session, its liveness lock and the tab's in-memory lock queues are gone,
    // and the old snapshot is still on disk.
    closeTab();
    first.unmount();
    blockWrite = false;
    vi.resetModules();
    const { useWorkspaceStore: freshUseWorkspaceStore } = await import(
      '../../hooks/useWorkspaceStore'
    );
    const reopened = render(<Flow adapter={adapter} useStore={freshUseWorkspaceStore} />);
    await waitFor(() => expect(screen.queryByText('Loading')).toBeNull());

    const notice = await screen.findByText(INTERRUPTED_ACTION_NOTICES.save);
    expect(notice).toBeTruthy();
    expect(screen.getByTestId('herd').textContent).toBe('');
    expect(adapter.read().animals).toHaveLength(0);
    expect(adapter.read().animals.some((animal) => animal.name === 'Notice Hazel')).toBe(false);

    // Save the animal again: the notice clears and the animal lands.
    fireEvent.click(screen.getByRole('button', { name: 'Save new animal' }));
    await waitFor(() => expect(adapter.read().animals).toHaveLength(1));
    await waitFor(() => expect(screen.queryByText(INTERRUPTED_ACTION_NOTICES.save)).toBeNull());
    expect(screen.getByTestId('herd').textContent).toBe('Notice Hazel');
    expect(adapter.read().animals[0].name).toBe('Notice Hazel');
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  }, 30_000);
});
