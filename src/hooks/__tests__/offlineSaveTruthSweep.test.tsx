// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: When requests fail while the browser still says online, every save notice
 * says the work stayed on this device and was not sent.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * One red-first test per save area fixed after the care-log notice: Bench, herd edits, notes,
 * tasks, shows and settings. Each boots the real store, marks connectivity unreachable through a
 * failed request, then saves and checks the status notice.
 */

import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { resetConnectivityStateForTests } from '../../storage/storageProtection';
import { checkForPwaUpdateNow } from '../../storage/pwaUpdateManager';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

beforeEach(() => {
  resetConnectivityStateForTests();
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => true });
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
});

afterEach(() => {
  cleanup();
  resetConnectivityStateForTests();
  vi.unstubAllGlobals();
});

async function bootUnreachable(snapshot = makeEmptySnapshot({ animals: [makeAnimal('animal-1', { name: 'Bramble' })] })) {
  const adapter = createMemoryStorageAdapter(snapshot);
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  await act(async () => {
    await checkForPwaUpdateNow();
  });
  return view;
}

describe('offline save notices across the rest of the app', () => {
  it('Bench save says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    let ok = false;
    await act(async () => {
      ok = (await view.result.current.commitBenchEntry({ animalId: 'animal-1', weightGrams: 3200 })).ok;
    });
    expect(ok).toBe(true);
    expect(view.result.current.statusMessage).toMatch(/saved on this device only\. Not sent\.$/);
  });

  it('herd animal edit says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    const animal = view.result.current.snapshot!.animals[0];
    await act(async () => {
      await view.result.current.saveAnimal({ ...animal, name: 'Bram' });
    });
    expect(view.result.current.statusMessage).toBe(
      'Bram (ANIMAL-1) saved on this device only. Not sent.'
    );
  });

  it('species memo pad save says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    const speciesId = view.result.current.snapshot!.speciesProfiles[0].id;
    await act(async () => {
      await view.result.current.saveSpeciesMemo(speciesId, 'Note for later');
    });
    expect(view.result.current.statusMessage).toBe(
      'Rabbit memo pad saved on this device only. Not sent.'
    );
  });

  it('task save says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    await act(async () => {
      await view.result.current.saveTask({
        species: 'Rabbit',
        title: 'Feed rabbits',
        category: 'Care',
        priority: 'Normal',
        startDateIso: '',
        dueDateIso: '',
        linkedAnimalId: '',
        linkedAnimalName: '',
        linkedBreedingId: '',
        completed: false,
      });
    });
    expect(view.result.current.statusMessage).toBe('Task Feed rabbits saved on this device only. Not sent.');
  });

  it('show save says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    await act(async () => {
      await view.result.current.saveShow({
        species: 'Rabbit',
        name: 'Spring Show',
        location: 'Fairgrounds',
        sanctioningBody: 'ARBA',
        eventDateIso: '2026-04-01',
        entryDeadlineIso: '',
        enteredAnimalIds: [],
        notes: '',
        results: [],
      });
    });
    expect(view.result.current.statusMessage).toBe(
      'Show "Spring Show" saved on this device only. Not sent.'
    );
  });

  it('settings save says on this device only and not sent', async () => {
    const view = await bootUnreachable();
    await act(async () => {
      await view.result.current.updateSettings({ workspaceName: 'Renamed Ranch' });
    });
    expect(view.result.current.statusMessage).toBe(
      'Workspace preferences saved locally on this device only. Not sent.'
    );
  });
});
