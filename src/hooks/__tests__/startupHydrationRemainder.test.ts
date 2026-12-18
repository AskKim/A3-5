// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: What the app does on the way back in — the deep link that names a pen or a chore
 * instead of an animal, the boot that crashes and recovers from a rolling backup, and the background
 * tidy-up (persistent-storage probe, conflict log pruning, health auto-repair) after the screen opens.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Behavioural suite for the `src/hooks/workspaceStore/useStartupHydration.ts` arms the earlier suites
 * left dark: `resolveStartupLanding`'s matched-species deep links for a cage or a chore, the
 * `recovered` result the hook turns into a visible error message, and `runDeferredStartupProbes`'
 * persistence probe, conflict retention and health auto-repair, driven through the hook the app mounts.
 *
 * Every expectation was read from the real function/hook first; the adapter is a stub whose
 * `initialize` either resolves a real-shaped snapshot or rejects, exactly as boot does.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { AppDeepLinkTarget } from '../../domain/qrCode';
import type { StorageAdapter } from '../../storage/storageAdapter';
import { resolveStartupLanding, useStartupHydration } from '../workspaceStore/useStartupHydration';

const rollingBackup = {
  key: 'rolling-1',
  savedAtIso: '2026-12-01T09:00:00.000Z',
};

const loadAllSyncConflictsFromIdb = vi.fn(async () => [] as never[]);
const deleteSyncConflictsFromIdb = vi.fn(async (_ids: string[]) => {});
const requestPersistentStorage = vi.fn();

vi.mock('../../storage/storageProtection', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/storageProtection')>();
  return {
    ...actual,
    listRollingSnapshotBackups: vi.fn(async () => [rollingBackup]),
    loadRollingSnapshotBackup: vi.fn(async () => makeEmptySnapshot()),
    requestPersistentStorage: () => requestPersistentStorage(),
  };
});

vi.mock('../../storage/localSyncChannels', () => ({
  loadAllSyncConflictsFromIdb: () => loadAllSyncConflictsFromIdb(),
  deleteSyncConflictsFromIdb: (ids: string[]) => deleteSyncConflictsFromIdb(ids),
}));

function makeDeepTarget(overrides: Partial<AppDeepLinkTarget> = {}): AppDeepLinkTarget {
  return {
    taskId: '',
    animalId: '',
    cageId: '',
    species: '',
    route: '',
    emergencyReset: false,
    hasDeepLink: false,
    ...overrides,
  };
}

function stubAdapter(snapshot: ReturnType<typeof makeEmptySnapshot> | Error): StorageAdapter {
  return {
    engineName: 'stub',
    initialize: async () => {
      if (snapshot instanceof Error) throw snapshot;
      return snapshot;
    },
    replaceSnapshot: vi.fn(async () => {}),
  } as unknown as StorageAdapter;
}

function makeDeps(adapter: StorageAdapter) {
  const setters = {
    setSnapshot: vi.fn(),
    setIsLoading: vi.fn(),
    setWipedRecoveryContext: vi.fn(),
    setErrorMessage: vi.fn(),
    setStartupSchemaNotice: vi.fn(),
    setStatusMessage: vi.fn(),
    setPedigreeGenerations: vi.fn(),
    setActiveSpeciesName: vi.fn(),
    setSelectedAnimalId: vi.fn(),
    setHighlightedCageId: vi.fn(),
    setHighlightedTaskId: vi.fn(),
    setRoute: vi.fn(),
    setStorageStatus: vi.fn(),
    setSyncConflicts: vi.fn(),
  };
  return {
    setters,
    deps: {
      adapterRef: { current: adapter },
      snapshotRef: { current: null },
      syncConflictsRef: { current: [] },
      refreshVaultAndColdStore: async () => {},
      ensureMaxRevIndexInitialized: async () => {},
      enqueueStoreMutation: <T,>(task: () => Promise<T>) => task(),
      ...setters,
    },
  };
}

beforeEach(() => {
  loadAllSyncConflictsFromIdb.mockReset();
  loadAllSyncConflictsFromIdb.mockResolvedValue([]);
  deleteSyncConflictsFromIdb.mockClear();
  requestPersistentStorage.mockReset();
  requestPersistentStorage.mockResolvedValue({ persisted: true });
});

describe('resolveStartupLanding — a link that names a pen or a chore', () => {
  const snapshot = makeEmptySnapshot({
    speciesProfiles: [{ name: 'Sheep' } as never],
  });
  snapshot.settings = { ...snapshot.settings, setupCompletedAt: '2026-01-01T00:00:00.000Z' };

  it('says the scanned animal was not found while still opening the named species herd', () => {
    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Sheep', animalId: 'gone', route: 'herd' }),
      null
    );

    expect(landing.activeSpeciesName).toBe('Sheep');
    expect(landing.route).toBe('herd');
    expect(landing.statusMessage).toBe(
      'Scanned animal profile was not found in local records on this device (it may have been deleted or live on another device).'
    );
  });

  it('says the linked cage was not found', () => {
    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Sheep', cageId: 'c9' }),
      null
    );

    expect(landing.statusMessage).toBe(
      'Linked cage or pen was not found in local records (it may have been deleted).'
    );
  });

  it('says the linked chore was not found', () => {
    const landing = resolveStartupLanding(
      snapshot,
      makeDeepTarget({ species: 'Sheep', taskId: 't9' }),
      null
    );

    expect(landing.statusMessage).toBe(
      'Linked calendar chore was not found in local records (it may have been deleted).'
    );
  });

  it('says so on this device when the species itself is not configured here', () => {
    expect(
      resolveStartupLanding(snapshot, makeDeepTarget({ animalId: 'x' }), null).statusMessage
    ).toBe('Scanned animal profile was not found in local records on this device.');
    expect(resolveStartupLanding(snapshot, makeDeepTarget({ cageId: 'x' }), null).statusMessage).toBe(
      'Linked cage or pen was not found in local records on this device.'
    );
    expect(
      resolveStartupLanding(snapshot, makeDeepTarget({ taskId: 'x' }), null).statusMessage
    ).toBe('Linked calendar chore was not found in local records on this device.');
  });
});

describe('useStartupHydration — the crash that recovers from a rolling backup', () => {
  it('opens the recovered workspace and says where it came from', async () => {
    const { deps, setters } = makeDeps(stubAdapter(new Error('disk went away')));

    renderHook(() => useStartupHydration(deps as never));

    await waitFor(() => expect(setters.setRoute).toHaveBeenCalledWith('home'));
    expect(setters.setErrorMessage).toHaveBeenCalledWith(
      'The local database could not be opened, so the app recovered your records from the last saved copy. Review your recent edits and download a backup, or open Settings -> Developer -> Diagnostics & Support to inspect logs.'
    );
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(setters.setSnapshot).toHaveBeenCalledTimes(1);
  });
});

describe('useStartupHydration — the deferred tidy-up after first paint', () => {
  it('prunes expired resolved conflicts and keeps the rest on screen', async () => {
    const kept = { conflict_id: 'c-open', resolved: false, detected_at: '2020-01-01T00:00:00.000Z' } as never;
    const expired = {
      conflict_id: 'c-old',
      resolved: true,
      resolved_at: '2020-01-01T00:00:00.000Z',
    } as never;
    loadAllSyncConflictsFromIdb.mockResolvedValue([kept, expired]);

    const { deps, setters } = makeDeps(stubAdapter(makeEmptySnapshot()));
    renderHook(() => useStartupHydration(deps as never));

    await waitFor(() => expect(setters.setSyncConflicts).toHaveBeenCalled());
    expect(setters.setSyncConflicts).toHaveBeenCalledWith([kept]);
    expect(deleteSyncConflictsFromIdb).toHaveBeenCalledWith(['c-old']);
  });

  it('survives a failed persistence probe without blanking the storage status', async () => {
    requestPersistentStorage.mockRejectedValue(new Error('denied'));

    const { deps, setters } = makeDeps(stubAdapter(makeEmptySnapshot()));
    renderHook(() => useStartupHydration(deps as never));

    await waitFor(() => expect(loadAllSyncConflictsFromIdb).toHaveBeenCalled());
    expect(setters.setStorageStatus).not.toHaveBeenCalled();
  });

  it('keeps the repaired workspace in memory when the re-save is refused', async () => {
    const broken = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Rabbit', weightGrams: -2 })],
    });
    const adapter = stubAdapter(broken);
    (adapter.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error('disk full')
    );
    const { deps, setters } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps as never));

    await waitFor(() => expect(adapter.replaceSnapshot).toHaveBeenCalled());
    // The boot still finishes: a refused repair save is a deferred warning, not a blank screen.
    expect(setters.setIsLoading).toHaveBeenCalledWith(false);
    expect(setters.setErrorMessage).not.toHaveBeenCalled();
  });

  it('does not touch the screen after the boot screen has gone', async () => {
    const { deps, setters } = makeDeps(stubAdapter(makeEmptySnapshot()));

    const view = renderHook(() => useStartupHydration(deps as never));
    view.unmount();

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(setters.setSyncConflicts).not.toHaveBeenCalled();
  });

  it('repairs a negative weight during boot and re-saves the workspace', async () => {
    const broken = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Rabbit', weightGrams: -5 })],
    });
    const adapter = stubAdapter(broken);
    const { deps } = makeDeps(adapter);

    renderHook(() => useStartupHydration(deps as never));

    await waitFor(() => expect(adapter.replaceSnapshot).toHaveBeenCalled());
    const saved = (adapter.replaceSnapshot as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0];
    expect(saved.animals[0].weightGrams).toBe(0);
  });
});
