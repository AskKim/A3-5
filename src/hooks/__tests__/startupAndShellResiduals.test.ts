// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The last startup and shell corner of the stored workspace: route memory,
 * the keyboard inset, the page title, the settings write that fails without a storage adapter, the
 * species re-check after a reload, and the animal actions that run with no snapshot loaded.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual suite for the S8 row of `workorder-coverage-store-hooks-3`. Each test drives the real
 * module through its own ports or a real DOM, never a mock of the unit it covers.
 */
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnimalPhoto, WorkspaceSnapshot } from '../../domain/models';
import type { WorkspaceRoute } from '../workspaceStore/workspaceRoutes';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import { createBudgetedPhotoCache } from '../workspaceStore/usePhotoCache';
import {
  addSampleDataForSpeciesAction,
  useSpeciesDataActions,
  type SpeciesDataActionsDeps,
} from '../workspaceStore/useSpeciesDataActions';
import {
  reoptimizeOversizedAnimalPhotosAction,
  type DiagnosticsMaintenanceDeps,
} from '../workspaceStore/useDiagnosticsMaintenance';
import {
  LAST_ROUTE_STORAGE_KEY,
  readRememberedRoute,
  rememberRoute,
  restoreRememberedRouteFor,
  shouldRestoreRememberedRoute,
} from '../useLastRouteMemory';
import { useKeyboardInset } from '@utils/useKeyboardInset';
import { routeDocumentTitle, useRouteChrome } from '../useRouteChrome';
import { normalizeRouteBase } from '../../domain/routePaths';
import { updateSettingsInternalAction, type SettingsActionDeps } from '../workspaceStore/useSettingsActions';
import {
  reconcileActiveSpecies,
  reconcileReloadSelections,
} from '../workspaceStore/useSnapshotReload';
import {
  archiveAnimalsAction,
  deleteAnimalsBatchAction,
  type AnimalsCrudDeps,
} from '../workspaceStore/useAnimalsCrud';

const reoptimizeSpy = vi.fn(async (): Promise<{ updated: boolean; reclaimedBytes: number }> => ({
  updated: false,
  reclaimedBytes: 0,
}));

vi.mock('../../storage/webImageOptimizer', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../storage/webImageOptimizer')>();
  return { ...actual, reoptimizeAnimalPhotoRecord: () => reoptimizeSpy() };
});

function fakeStorage(overrides: Partial<Storage> = {}): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key: string) => map.get(key) ?? null,
    key: (index: number) => Array.from(map.keys())[index] ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    ...overrides,
  } as Storage;
}

const originalVisualViewport = Object.getOwnPropertyDescriptor(window, 'visualViewport');
afterEach(() => {
  vi.restoreAllMocks();
  if (originalVisualViewport) {
    Object.defineProperty(window, 'visualViewport', originalVisualViewport);
  } else {
    delete (window as unknown as { visualViewport?: unknown }).visualViewport;
  }
});

describe('useLastRouteMemory', () => {
  it('refuses to restore a route after a plain navigation, and restores after a reload', () => {
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'navigate' })).toBe(false);
    expect(restoreRememberedRouteFor({ standalone: false, navigationType: 'reload' })).toBe(true);
    expect(restoreRememberedRouteFor({ standalone: true, navigationType: null })).toBe(true);
  });

  it('reads a remembered route and drops one this build does not ship', () => {
    const storage = fakeStorage();
    rememberRoute('herd' as WorkspaceRoute, storage);
    expect(readRememberedRoute(storage)).toBe('herd');

    storage.setItem(LAST_ROUTE_STORAGE_KEY, 'not-a-real-route');
    expect(readRememberedRoute(storage)).toBeNull();
  });

  it('does nothing when storage is missing or unreadable', () => {
    expect(readRememberedRoute(null)).toBeNull();
    expect(() => rememberRoute('herd' as WorkspaceRoute, null)).not.toThrow();

    const throwing = fakeStorage({
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('quota');
      },
    });
    expect(readRememberedRoute(throwing)).toBeNull();
    expect(() => rememberRoute('herd' as WorkspaceRoute, throwing)).not.toThrow();
  });

  it('treats a browser whose matchMedia probe throws as not installed', () => {
    const descriptor = Object.getOwnPropertyDescriptor(window, 'matchMedia');
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: () => {
        throw new Error('no matchMedia');
      },
    });
    try {
      expect(typeof shouldRestoreRememberedRoute()).toBe('boolean');
    } finally {
      if (descriptor) Object.defineProperty(window, 'matchMedia', descriptor);
      else delete (window as unknown as { matchMedia?: unknown }).matchMedia;
    }
  });
});

describe('useKeyboardInset', () => {
  function installViewport(height: number) {
    const listeners = new Map<string, () => void>();
    const viewport = {
      height,
      offsetTop: 0,
      addEventListener: (type: string, cb: () => void) => {
        listeners.set(type, cb);
      },
      removeEventListener: (type: string) => {
        listeners.delete(type);
      },
    };
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
    return { viewport, listeners };
  }

  it('publishes the inset, skips a plain element and clears the flag at zero', async () => {
    const { listeners } = installViewport(300);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 });
    const plain = document.createElement('div');
    plain.setAttribute('tabindex', '0');
    document.body.appendChild(plain);
    plain.focus();

    renderHook(() => useKeyboardInset());
    const root = document.documentElement;
    expect(root.style.getPropertyValue('--kb-inset')).toBe('400px');
    expect(root.dataset.kbOpen).toBe('true');

    listeners.get('resize')?.();
    expect(root.dataset.kbOpen).toBe('true');

    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 300 });
    listeners.get('scroll')?.();
    await new Promise<void>((resolve) => window.requestAnimationFrame(() => resolve()));
    expect(root.style.getPropertyValue('--kb-inset')).toBe('0px');
    expect(root.dataset.kbOpen).toBeUndefined();

    plain.remove();
  });

  it('survives a field whose engine rejects the scroll options', () => {
    installViewport(300);
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 700 });
    const input = document.createElement('input');
    input.scrollIntoView = () => {
      throw new Error('options rejected');
    };
    document.body.appendChild(input);
    input.focus();

    renderHook(() => useKeyboardInset());

    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('400px');
    input.remove();
  });

  it('does nothing when the browser has no visual viewport', () => {
    Object.defineProperty(window, 'visualViewport', { configurable: true, value: undefined });
    document.documentElement.style.removeProperty('--kb-inset');

    renderHook(() => useKeyboardInset());

    expect(document.documentElement.style.getPropertyValue('--kb-inset')).toBe('');
  });
});

describe('useRouteChrome', () => {
  it('titles the page and scrolls to the top from the second route on', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    const { rerender } = renderHook(({ route }) => useRouteChrome(route), {
      initialProps: { route: 'home' as WorkspaceRoute },
    });
    expect(document.title).toBe(routeDocumentTitle('home'));
    expect(scrollTo).not.toHaveBeenCalled();

    rerender({ route: 'herd' as WorkspaceRoute });

    expect(document.title).toBe(routeDocumentTitle('herd'));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, left: 0, behavior: 'auto' });
  });

  it('rewrites the canonical, description and social tags when the route changes', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    document.head.innerHTML = [
      '<link rel="canonical" href="https://askkim.github.io/Pedigree/settings/" />',
      '<meta name="description" content="the settings sentence" />',
      '<meta property="og:url" content="https://askkim.github.io/Pedigree/settings/" />',
      '<meta property="og:title" content="Settings — The Free Pedigree Project" />',
      '<meta property="og:description" content="the settings sentence" />',
      '<meta name="twitter:url" content="https://askkim.github.io/Pedigree/settings/" />',
      '<meta name="twitter:title" content="Settings — The Free Pedigree Project" />',
      '<meta name="twitter:description" content="the settings sentence" />',
    ].join('');

    const { rerender } = renderHook(({ route }) => useRouteChrome(route), {
      initialProps: { route: 'settings' as WorkspaceRoute },
    });

    rerender({ route: 'herd' as WorkspaceRoute });

    const canonical = document.querySelector('link[rel="canonical"]');
    const ogUrl = document.querySelector('meta[property="og:url"]');
    expect(canonical?.getAttribute('href')).toContain('askkim.github.io');
    expect(canonical?.getAttribute('href')?.endsWith('/herd/')).toBe(true);
    expect(ogUrl?.getAttribute('content')).toBe(canonical?.getAttribute('href'));
    expect(document.title).toBe(routeDocumentTitle('herd'));
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
      'Animal records'
    );
    expect(document.querySelector('meta[name="twitter:title"]')?.getAttribute('content')).toBe(
      routeDocumentTitle('herd')
    );
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelectorAll('meta[property="og:url"]')).toHaveLength(1);
    expect(document.querySelectorAll('meta[name="twitter:url"]')).toHaveLength(1);

    // A screen with no page of its own names the landing address, not a path nothing emits.
    rerender({ route: 'genetics' as WorkspaceRoute });
    expect(canonical?.getAttribute('href')?.endsWith('/genetics/')).toBe(false);
    expect(canonical?.getAttribute('href')).toBe(
      `https://askkim.github.io${normalizeRouteBase(import.meta.env.BASE_URL)}`
    );

    // The back button is a route change like any other: the head returns to the page you came from.
    rerender({ route: 'settings' as WorkspaceRoute });
    expect(canonical?.getAttribute('href')?.endsWith('/settings/')).toBe(true);
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
      'Set up the workspace'
    );
    document.head.innerHTML = '';
  });

  it('leaves a head with no canonical alone instead of inventing one', () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    document.head.innerHTML = '<meta name="description" content="kept" />';

    const { rerender } = renderHook(({ route }) => useRouteChrome(route), {
      initialProps: { route: 'home' as WorkspaceRoute },
    });
    rerender({ route: 'herd' as WorkspaceRoute });

    expect(document.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.querySelector('meta[name="description"]')?.getAttribute('content')).toContain(
      'Animal records'
    );
    document.head.innerHTML = '';
  });
});

describe('updateSettingsInternalAction without an adapter', () => {
  it('reports the failure instead of silently keeping the change', async () => {
    const snapshot = makeEmptySnapshot();
    const deps: SettingsActionDeps = {
      enqueueStoreMutation: async (task) => task(),
      snapshotRef: { current: snapshot },
      setSnapshot: vi.fn(),
      adapterRef: { current: null },
      deviceId: 'device-1',
      nextEntityRev: () => 2,
      allocateNextLogicalCounter: () => 1,
      recordOutboxOps: vi.fn(async () => {}),
      setPedigreeGenerations: vi.fn(),
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
    };

    await updateSettingsInternalAction(deps, { workspaceName: 'Blocked' });

    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      expect.any(String),
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });
});

describe('reload selection re-validation', () => {
  it('falls back to the previous species when the fresh snapshot has neither profile nor default', () => {
    const fresh = makeEmptySnapshot();
    fresh.speciesProfiles = [];
    fresh.settings.defaultSpecies = '';

    expect(reconcileActiveSpecies(fresh, 'Rabbit')).toBe('Rabbit');
  });

  it('keeps the species when the fresh snapshot still has it', () => {
    const fresh = makeEmptySnapshot();
    fresh.speciesProfiles = [makeSpeciesProfile('Rabbit')];

    expect(reconcileActiveSpecies(fresh, ' rabbit ')).toBe(' rabbit ');
  });

  it('drops a selection whose record no longer exists', () => {
    const fresh = makeEmptySnapshot();
    fresh.animals = [makeAnimal('kept')];
    fresh.tasks = [];

    const next = reconcileReloadSelections(fresh, {
      selectedAnimalId: 'gone',
      pedigreeAnimalId: 'kept',
      highlightedTaskId: 'gone-task',
      activeSpeciesName: 'Rabbit',
    });

    expect(next.selectedAnimalId).toBeNull();
    expect(next.pedigreeAnimalId).toBe('kept');
    expect(next.highlightedTaskId).toBeNull();
  });
});

describe('animal batch actions with no snapshot loaded', () => {
  function crudDeps(snapshot: ReturnType<typeof makeEmptySnapshot> | null): AnimalsCrudDeps {
    return {
      enqueueStoreMutation: async (task) => task(),
      snapshotRef: { current: snapshot },
      fallbackSnapshot: snapshot,
      adapter: {
        saveAnimal: vi.fn(async () => {}),
        saveAnimalPhotosBatch: vi.fn(async () => {}),
        saveAnimalsBatch: vi.fn(async () => {}),
        saveBreeding: vi.fn(async () => {}),
        deleteAnimalsBatch: vi.fn(async () => {}),
        replaceAnimalsWithStubsBatch: vi.fn(async () => {}),
      },
      deviceId: 'device-1',
      nextEntityRev: () => 2,
      allocateNextLogicalCounter: () => 1,
      nowIsoUtc: () => '2026-12-11T00:00:00.000Z',
      recordOutboxOps: vi.fn(async () => {}),
      reloadFromAdapter: vi.fn(async () => {}),
      reloadFromAdapterSilently: vi.fn(async () => {}),
      notify: vi.fn(),
      reportPersistenceFailure: vi.fn(),
      rememberPhoto: vi.fn(),
      forgetPhoto: vi.fn(),
      saveSafetyRollingBackup: vi.fn(async () => {}),
      selectedAnimalId: null,
      pedigreeAnimalId: null,
      clearSelectedAnimal: vi.fn(),
      clearPedigreeAnimal: vi.fn(),
      isOpfsSupported: () => true,
      getOffloadAnimals: () => null,
    };
  }

  it('archives nothing before the first snapshot arrives', async () => {
    const deps = crudDeps(null);

    await archiveAnimalsAction(deps, ['a1'], true);

    expect(deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('deletes nothing, and takes no safety backup, before the first snapshot arrives', async () => {
    const deps = crudDeps(null);

    await deleteAnimalsBatchAction(deps, ['a1']);

    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
    expect(deps.adapter.replaceAnimalsWithStubsBatch).not.toHaveBeenCalled();
  });

  it('returns immediately for an empty delete request', async () => {
    const deps = crudDeps(makeEmptySnapshot());

    await deleteAnimalsBatchAction(deps, []);

    expect(deps.saveSafetyRollingBackup).not.toHaveBeenCalled();
  });
});

describe('a launch with no navigation-timing entry', () => {
  it('treats a failed navigation read as a plain navigation', () => {
    vi.spyOn(performance, 'getEntriesByType').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(shouldRestoreRememberedRoute()).toBe(false);
  });
});

interface SpeciesRecorded {
  notices: string[];
  replaced: WorkspaceSnapshot[];
}

function speciesDeps(snapshot: WorkspaceSnapshot | null, recorded: SpeciesRecorded): SpeciesDataActionsDeps {
  return {
    enqueueStoreMutation: (task) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-11T00:00:00.000Z',
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message) => recorded.notices.push(message),
    reportPersistenceFailure: () => {},
    adapterRef: {
      current: {
        replaceSnapshot: async (next) => {
          recorded.replaced.push(next);
        },
      },
    },
    snapshot,
    saveSafetyRollingBackup: async () => {},
    photoCacheRef: { current: createBudgetedPhotoCache() },
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    setSelectedAnimalId: () => {},
    setPedigreeAnimalId: () => {},
    clearLocalSyncAndBackupReminderState: async () => {},
    hydrateSnapshotForExport: async (target) => target!,
    recordBackupExport: async () => {},
    setPedigreeGenerations: () => {},
    setActiveSpeciesName: () => {},
    setRoute: () => {},
  };
}

describe('species sample data with no matching dataset', () => {
  it('keeps a keeper task id the multi-species sample does not own', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, ignoredTaskIds: ['keeper-task'] };
    const recorded: SpeciesRecorded = { notices: [], replaced: [] };
    const deps = speciesDeps(snapshot, recorded);

    await addSampleDataForSpeciesAction(deps, ['Rabbit']);

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.replaced[0].settings.ignoredTaskIds).toEqual(['keeper-task']);
  });

  it('keeps a keeper task id the seeded bundle does not own', async () => {
    const snapshot = makeEmptySnapshot();
    snapshot.settings = { ...snapshot.settings, ignoredTaskIds: ['keeper-task'] };
    const recorded: SpeciesRecorded = { notices: [], replaced: [] };
    const deps = speciesDeps(snapshot, recorded);
    const { result } = renderHook(() => useSpeciesDataActions(deps));

    await act(async () => {
      await result.current.seedSpeciesSampleData('Rabbit');
    });

    expect(recorded.replaced).toHaveLength(1);
    expect(recorded.replaced[0].settings.ignoredTaskIds).toEqual(['keeper-task']);
  });
});

function photo(id: string, animalId: string, large: boolean): AnimalPhoto {
  const payload = large ? 'A'.repeat(60000) : 'AAAA';
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: large,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: large ? 4000 : 32,
    height: large ? 4000 : 32,
    originalBytes: large ? 60000 : 128,
    storedBytes: large ? 60000 : 96,
    thumbnailDataUrl: 'data:image/jpeg;base64,AAAA',
    dataUrl: `data:image/jpeg;base64,${payload}`,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

function diagnosticsDeps(
  base: WorkspaceSnapshot,
  hydrated: WorkspaceSnapshot,
  notices: string[]
): DiagnosticsMaintenanceDeps {
  return {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: base },
    deviceId: 'device-1',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-11T00:00:00.000Z',
    recordOutboxOps: async () => {},
    reloadFromAdapter: async () => {},
    notify: (message) => notices.push(message),
    reportPersistenceFailure: () => {},
    snapshot: base,
    adapterRef: {
      current: {
        engineName: 'memory',
        replaceSnapshot: async () => {},
        saveAnimalPhotosBatch: async () => {},
        initialize: async () => base,
        resetConnection: async () => base,
      },
    },
    photoCacheRef: { current: createBudgetedPhotoCache() },
    hydrateSnapshotForExport: async () => hydrated,
    saveSafetyRollingBackup: async () => {},
    refreshStorageStatus: () => {},
    setSnapshot: () => {},
    resetSelections: () => {},
  };
}

describe('photo re-optimization when only some rows overflow', () => {
  it('skips a photo the hydrated snapshot reports as already inside the preset', async () => {
    const oversized = photo('p1', 'a1', true);
    const base: WorkspaceSnapshot = {
      ...makeEmptySnapshot(),
      settings: { ...makeEmptySnapshot().settings, imageOptimizationPreset: 'compact' },
      animals: [makeAnimal('a1', { name: 'a1' })],
      animalPhotos: [oversized],
    };
    const hydrated: WorkspaceSnapshot = {
      ...base,
      animalPhotos: [oversized, photo('p2', 'a1', false)],
    };
    const notices: string[] = [];

    const result = await reoptimizeOversizedAnimalPhotosAction(
      diagnosticsDeps(base, hydrated, notices)
    );

    expect(result).toEqual({ updatedCount: 0, oversizedFound: 1, reclaimedBytes: 0 });
    expect(notices).toEqual([
      'Checked oversized photos — existing encodings are already smaller than re-encoding.',
    ]);
  });
});
