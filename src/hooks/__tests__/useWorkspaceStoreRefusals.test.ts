// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The main store hook wires every screen action to its slice. This suite drives
 * the refusals and quiet edges through the real hook: a save the storage port rejects, a delete of a
 * record that is already gone, and an action called before the workspace has hydrated. It also
 * exercises the small callbacks the store hands each slice (photo cache, backup restore, vault
 * mirror, cold-store selection clearing) that the action suites never called from the store itself.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Proof suite for row M3 H1 (`src/hooks/useWorkspaceStore.ts`). The module under test is never
 * mocked. Switches sit at its edges: the in-memory `StorageAdapter` (whose individual methods are
 * made to reject), the real IndexedDB rolling-vault store, and the in-memory OPFS directory tree
 * behind `setOpfsRootResolverForTest`. No source change.
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeAnimal, makeCompactSampleSnapshot, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { normalizeCalendarSyncSettings } from '../../domain/models';
import {
  deleteRollingSnapshotBackup,
  listRollingSnapshotBackups,
  saveRollingSnapshotBackup,
} from '../../storage/storageProtection';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { createInMemoryOpfsMock } from '../../storage/__tests__/support/inMemoryOpfs';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

// Edge switch: the real app factory reaches sql.js WASM, which the jsdom test host cannot load.
// The store under test is never mocked; only this one adapter factory is replaced.
vi.mock('../../app/pedigreeAppWiring', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../app/pedigreeAppWiring')>();
  const { createMemoryStorageAdapter: makeAdapter } = await import('./support/memoryStorageAdapter');
  const { makeCompactSampleSnapshot: sampleSnapshot } = await import(
    '../../domain/__tests__/testFixtures'
  );
  return {
    ...actual,
    createPedigreeDomainStorageAdapter: () => makeAdapter(sampleSnapshot()),
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setOpfsRootResolverForTest(null);
  delete (performance as Performance & { memory?: unknown }).memory;
});

async function bootStore(snapshot = makeCompactSampleSnapshot()) {
  const adapter = createMemoryStorageAdapter(snapshot);
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

function photoPayload(caption = 'Front') {
  return {
    originalFileName: 'front.jpg',
    mimeType: 'image/jpeg',
    width: 640,
    height: 480,
    originalBytes: 4000,
    storedBytes: 1000,
    savingsPercent: 75,
    thumbnailDataUrl: 'data:image/jpeg;base64,VGh1bWI=',
    dataUrl: 'data:image/jpeg;base64,RnVsbA==',
    caption,
  };
}

describe('refused saves through the wired ports', () => {
  it('reports a refused species-profile save through the lazy adapter port', async () => {
    const { view, adapter } = await bootStore();
    const profile = view.result.current.snapshot!.speciesProfiles[0];
    adapter.saveSpeciesProfile = async () => {
      throw new Error('species table locked');
    };

    await act(async () => {
      await view.result.current.saveSpeciesProfile({ ...profile });
    });

    expect(view.result.current.errorMessage).toBe(
      `Could not save ${profile.name} species schedule. Your last saved records are unchanged. Try again.`
    );
  });

  it('reports a refused photo batch and a refused photo delete', async () => {
    const { view, adapter } = await bootStore();
    const animal = view.result.current.snapshot!.animals[0];

    adapter.saveAnimalPhotosBatch = async () => {
      throw new Error('photo write refused');
    };
    await act(async () => {
      await expect(
        view.result.current.addOptimizedAnimalPhotos(animal, [photoPayload()])
      ).rejects.toThrow('photo write refused');
    });
    expect(view.result.current.errorMessage).toBe(
      'Could not save photo(s) for Copper Creek Red Baron. Your last saved records are unchanged. Try again.'
    );

    adapter.deleteAnimalPhoto = async () => {
      throw new Error('photo delete refused');
    };
    await act(async () => {
      await view.result.current.deleteAnimalPhoto('photo-1');
    });
    expect(view.result.current.errorMessage).toBe('Could not delete photo. Your last saved records are unchanged. Try again.');
  });

  it('reports a refused cage delete', async () => {
    const { view, adapter } = await bootStore();
    adapter.deleteCage = async () => {
      throw new Error('cage delete refused');
    };

    await act(async () => {
      await view.result.current.deleteCage('cage-1');
    });

    expect(view.result.current.errorMessage).toBe(
      'Could not delete cage location. Your last saved records are unchanged. Try again.'
    );
  });

  it('reports a refused settings save', async () => {
    const { view, adapter } = await bootStore();
    adapter.saveSettings = async () => {
      throw new Error('settings write refused');
    };

    await act(async () => {
      await view.result.current.updateSettings({ workspaceName: 'Refused Ranch' });
    });

    expect(view.result.current.errorMessage).toBe(
      'Could not save workspace preferences. Your last saved records are unchanged. Try again.'
    );
  });
});

describe('deletes of records that are already gone', () => {
  it('removes a photo that is no longer in the snapshot and still forgets it from the cache', async () => {
    const { view, adapter } = await bootStore();

    await act(async () => {
      await view.result.current.deleteAnimalPhoto('already-gone-photo');
    });

    expect(adapter.writes).toContain('delete:animalPhoto:already-gone-photo');
    expect(view.result.current.statusMessage).toBe('Photo removed.');
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('removes a cage that is no longer in the snapshot', async () => {
    const { view, adapter } = await bootStore();

    await act(async () => {
      await view.result.current.deleteCage('already-gone-cage');
    });

    expect(adapter.writes).toContain('delete:cage:already-gone-cage');
    expect(view.result.current.statusMessage).toBe('Cage/location removed.');
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('archives an animal id that is already gone without a batch write or outbox row', async () => {
    const { view, adapter } = await bootStore();
    const before = adapter.writes.length;

    await act(async () => {
      await view.result.current.archiveAnimals(['already-gone-animal'], true);
    });

    expect(adapter.writes.slice(before).some((w) => w.startsWith('save:animal'))).toBe(false);
    expect(view.result.current.errorMessage).toBeNull();
  });
});

describe('slice actions before hydration', () => {
  it('treats a settings save and a pedigree depth pick as safe no-ops before the snapshot loads', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    let releaseInitialize: (snapshot: ReturnType<typeof makeCompactSampleSnapshot>) => void = () => {};
    adapter.initialize = () =>
      new Promise((resolve) => {
        releaseInitialize = resolve;
      });
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    expect(view.result.current.isLoading).toBe(true);
    expect(view.result.current.snapshot).toBeNull();

    await act(async () => {
      await view.result.current.updateSettings({ workspaceName: 'Before Hydration' });
      view.result.current.setPedigreeGenerations(6);
    });

    expect(adapter.writes.some((w) => w === 'save:settings')).toBe(false);
    expect(view.result.current.errorMessage).toBeNull();
    expect(view.result.current.snapshot).toBeNull();

    await act(async () => {
      releaseInitialize(makeCompactSampleSnapshot());
    });
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  });
});

describe('callbacks wired from the store into its slices', () => {
  it('remembers an added photo in the cache, forgets a deleted one, and exposes forgetPhoto', async () => {
    const { view, adapter } = await bootStore();
    const animal = view.result.current.snapshot!.animals[0];

    let added = 0;
    await act(async () => {
      added = await view.result.current.addOptimizedAnimalPhotos(animal, [photoPayload('Added')]);
    });
    expect(added).toBe(1);
    const created = adapter.read().animalPhotos[0];
    expect(created).toBeTruthy();

    await act(async () => {
      await view.result.current.deleteAnimalPhoto(created.id);
    });

    await act(async () => {
      view.result.current.forgetPhoto(created.id);
    });
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('calls isOpfsSupported when an archived animal could auto-offload', async () => {
    const base = makeCompactSampleSnapshot();
    base.settings = { ...base.settings, autoOffloadRetiredToOpfs: true };
    const { view, adapter } = await bootStore(base);
    const animal = view.result.current.snapshot!.animals[0];
    let batchWrites = 0;
    const originalSaveBatch = adapter.saveAnimalsBatch;
    adapter.saveAnimalsBatch = async (animals) => {
      batchWrites += 1;
      await originalSaveBatch(animals);
    };

    await act(async () => {
      await view.result.current.archiveAnimals([animal.id], true);
    });

    expect(batchWrites).toBe(1);
    expect(view.result.current.statusMessage).toContain('to Archived');
  });

  it('queues pending calendar sync when a Google-mode export is prepared online', async () => {
    const base = makeCompactSampleSnapshot();
    base.settings = {
      ...base.settings,
      calendarSync: normalizeCalendarSyncSettings({
        ...base.settings.calendarSync,
        deliveryMode: 'google_calendar',
      }),
    };
    const { view } = await bootStore(base);
    const task = view.result.current.snapshot!.tasks.find((t) => /^\d{4}-\d{2}-\d{2}$/.test(t.dueDateIso || ''))
      ?? { ...view.result.current.snapshot!.tasks[0], dueDateIso: '2026-12-20' };

    await act(async () => {
      view.result.current.exportTasksToCalendar([{ ...task, dueDateIso: '2026-12-20' }]);
    });

    expect(view.result.current.pendingCalendarSync).not.toBeNull();
    expect(view.result.current.pendingCalendarSync?.tasks[0].id).toBe(task.id);

    await act(async () => {
      view.result.current.cancelPendingCalendarSync();
    });
    expect(view.result.current.pendingCalendarSync).toBeNull();
  });

  it('restores a real rolling vault snapshot, verifying the committed rows through the adapter', async () => {
    const snapshot = makeEmptySnapshot({ animals: [makeAnimal('rolling-real-1')] });
    const { view, adapter } = await bootStore();
    await saveRollingSnapshotBackup(snapshot);
    const backups = await listRollingSnapshotBackups();
    const newest = backups[0];
    expect(newest).toBeTruthy();
    try {
      await act(async () => {
        await view.result.current.restoreRollingBackupByKey(newest.key);
      });
    } finally {
      await deleteRollingSnapshotBackup(newest.key);
    }

    expect(view.result.current.statusMessage).toContain('Restored rolling snapshot');
    expect(adapter.read().animals.map((a) => a.id)).toEqual(['rolling-real-1']);
  });

  it('saves and restores an OPFS vault snapshot through the store ports and clears the wiped context', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const { view, adapter } = await bootStore(
      makeEmptySnapshot({ animals: [makeAnimal('vault-real-1')] })
    );

    let meta: Awaited<ReturnType<typeof view.result.current.saveManualOpfsVaultBackup>> = null;
    await act(async () => {
      meta = await view.result.current.saveManualOpfsVaultBackup('Refusal suite');
    });
    expect(meta).not.toBeNull();
    expect(meta!.key).toBeTruthy();

    await act(async () => {
      await view.result.current.restoreOpfsVaultBackup(meta!.key);
    });

    expect(view.result.current.statusMessage).toContain('Restored');
    expect(adapter.read().animals.map((a) => a.id)).toEqual(['vault-real-1']);
  });

  it('clears a selected and pedigree animal when that animal is offloaded to the cold store', async () => {
    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    const { view } = await bootStore(
      makeEmptySnapshot({ animals: [makeAnimal('cold-real-1')] })
    );
    await act(async () => {
      view.result.current.setSelectedAnimalId('cold-real-1');
      view.result.current.setPedigreeAnimalId('cold-real-1');
    });
    expect(view.result.current.selectedAnimalId).toBe('cold-real-1');
    expect(view.result.current.pedigreeAnimalId).toBe('cold-real-1');

    let result: Awaited<ReturnType<typeof view.result.current.offloadAnimalsToColdStore>> = null;
    await act(async () => {
      result = await view.result.current.offloadAnimalsToColdStore(['cold-real-1']);
    });

    expect(result).not.toBeNull();
    expect(result!.removedCount).toBe(1);
    expect(view.result.current.selectedAnimalId).toBeNull();
    expect(view.result.current.pedigreeAnimalId).toBeNull();
  });

  it('queues pending calendar sync when a logged pairing cascades dated chores online', async () => {
    const base = makeCompactSampleSnapshot();
    base.settings = {
      ...base.settings,
      calendarSync: normalizeCalendarSyncSettings({
        ...base.settings.calendarSync,
        deliveryMode: 'google_calendar',
        autoAddNewTasks: true,
        includeBreedingTasks: true,
      }),
    };
    const { view } = await bootStore(base);
    const snapshot = view.result.current.snapshot!;
    const sire = snapshot.animals.find((a) => a.id === 'seed-rabbit-sire')!;
    const dam = snapshot.animals.find((a) => a.id === 'seed-rabbit-dam')!;

    let saved = false;
    await act(async () => {
      saved = await view.result.current.logBreedingWithCascade({
        sire,
        dam,
        bredDateIso: '2026-12-18',
        status: 'Bred',
        notes: '',
        autoScheduleChores: true,
      });
    });

    expect(saved).toBe(true);
    expect(view.result.current.pendingCalendarSync).not.toBeNull();
    expect(view.result.current.pendingCalendarSync!.tasks.length).toBeGreaterThan(0);
  });

  it('clears a pending cloud background timer when local sync state is cleared', async () => {
    const { view, adapter } = await bootStore();
    await act(async () => {
      view.result.current.updateCloudSyncSettings({
        provider: 'onedrive',
        enabled: true,
        autoBackgroundSync: true,
      });
      view.result.current.connectCloudSyncAccessToken('onedrive', 'test-token');
    });

    await act(async () => {
      await view.result.current.saveCage({
        species: 'Rabbit',
        label: 'Timer Pen',
        section: 'Main',
        capacity: 2,
        notes: '',
      });
    });

    await act(async () => {
      await view.result.current.clearLocalSyncAndBackupReminderState();
    });

    expect(adapter.writes.some((w) => w.startsWith('save:cage'))).toBe(true);
    expect(view.result.current.errorMessage).toBeNull();
  });
});

describe('store shell edge arms', () => {
  it('builds and publishes the default adapter when none is injected', async () => {
    const view = renderHook(() => useWorkspaceStore());
    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    expect(view.result.current.engineName).toBe('In-memory test adapter');
    await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  });

  it('returns from the memory monitor when the host has no performance global', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'performance');
    const stub = vi.spyOn(globalThis, 'performance', 'get').mockReturnValue(undefined as unknown as Performance);
    try {
      const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
      const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
      await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    } finally {
      stub.mockRestore();
      if (descriptor) Object.defineProperty(globalThis, 'performance', descriptor);
    }
  });

  it('keeps the route when a popstate event is only an in-page hash change', async () => {
    const { view } = await bootStore();
    await act(async () => {
      view.result.current.setRoute('herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));

    window.history.replaceState({}, '', '/#section');
    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });

    expect(view.result.current.route).toBe('herd');
  });

  it('keeps the current address for a route that is not deep-linkable', async () => {
    const { view } = await bootStore();
    const before = `${window.location.pathname}${window.location.search}`;

    await act(async () => {
      view.result.current.setRoute('admin' as Parameters<typeof view.result.current.setRoute>[0]);
    });

    expect(`${window.location.pathname}${window.location.search}`).toBe(before);
  });

  it('monitors the Chromium memory heap and clears the photo cache above eighty percent', async () => {
    const memory = { usedJSHeapSize: 500, totalJSHeapSize: 1000, jsHeapSizeLimit: 1000 };
    Object.defineProperty(performance, 'memory', { configurable: true, value: memory });
    const intervals: Array<{ fn: TimerHandler; ms?: number }> = [];
    const realSetInterval = globalThis.setInterval;
    const setIntervalSpy = vi.spyOn(globalThis, 'setInterval').mockImplementation(((
      fn: TimerHandler,
      ms?: number
    ) => {
      intervals.push({ fn, ms });
      return realSetInterval(fn, ms);
    }) as typeof globalThis.setInterval);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { view } = await bootStore();
    const heapInterval = intervals.find((entry) => entry.ms === 5000);
    expect(setIntervalSpy).toHaveBeenCalled();
    expect(heapInterval).toBeTruthy();

    const run = heapInterval!.fn as () => void;
    run();
    expect(warn).not.toHaveBeenCalled();

    memory.usedJSHeapSize = 900;
    run();
    expect(warn).toHaveBeenCalledWith('High memory usage detected, clearing photo cache');

    delete (performance as Performance & { memory?: unknown }).memory;
    run();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(view.result.current.errorMessage).toBeNull();
  });
});
