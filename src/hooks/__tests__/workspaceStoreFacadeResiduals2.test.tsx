// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Second residual pass over the store facade itself. The first pass covered the failure wording and
 * the simple history guards; this one covers the remainder: the route stack's fifty-step trim, the
 * back step from a single recorded route, a back event that arrives during loading or carries no
 * state, the feed tag-photo auto-purge effect (window off, purge due, and a hidden tab), and the
 * small public controls that no action suite calls (`openGrowthCompareForAnimals`, the canary
 * dismissal, clearing a live error, switching species).
 */
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { IPlatformBridge } from '@engine/bridge/index';
import type { FeedBatch, WorkspaceSnapshot } from '../../domain/models';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: 'visible',
  });
});

function makeFeedBatch(overrides: Partial<FeedBatch> = {}): FeedBatch {
  return {
    id: 'feed-1',
    species: 'Rabbit',
    brand: 'Copper Mill',
    productName: 'Grower Pellets',
    lotNumber: 'LOT-1',
    millCode: 'M-1',
    manufactureDateIso: '2020-01-01',
    purchaseDateIso: '2020-01-02',
    bagCount: 2,
    bagWeightValue: 50,
    bagWeightUnit: 'lbs',
    totalQuantity: 100,
    remainingQuantity: 80,
    lowStockThreshold: 10,
    supplierName: 'Feed Store',
    notes: '',
    tagPhotoCapturedDateIso: '2020-01-02',
    tagPhotoThumbnailDataUrl: 'data:image/jpeg;base64,TAGTHUMB',
    createdAt: '2020-01-02T10:00:00.000Z',
    updatedAt: '2020-01-02T10:00:00.000Z',
    ...overrides,
  };
}

function nativeBridge(): IPlatformBridge {
  return {
    getCapabilities: () => ({ hasNativeBridge: true }),
    registerBackHandler: () => () => undefined,
  } as unknown as IPlatformBridge;
}

async function bootStore(
  snapshot: WorkspaceSnapshot = makeCompactSampleSnapshot(),
  bridge?: IPlatformBridge
) {
  const adapter = createMemoryStorageAdapter(snapshot);
  const view = renderHook(() =>
    useWorkspaceStore(bridge ? { storageAdapter: adapter, bridge } : { storageAdapter: adapter })
  );
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

describe('browser history residual arms', () => {
  it('trims the recorded route stack after fifty steps and still steps back', async () => {
    const { view } = await bootStore();

    for (let step = 0; step < 60; step += 1) {
      const route = step % 2 === 0 ? 'herd' : 'dashboard';
      await act(async () => {
        view.result.current.setRoute(route);
      });
    }
    await waitFor(() => expect(view.result.current.route).toBe('dashboard'));

    let stepped = false;
    await act(async () => {
      stepped = view.result.current.goBack();
    });
    expect(stepped).toBe(true);
    expect(view.result.current.route).toBe('herd');
  });

  it('steps back from a single recorded route to home, then refuses at home', async () => {
    const { view } = await bootStore(makeCompactSampleSnapshot(), nativeBridge());

    await act(async () => {
      view.result.current.setRoute('herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));

    let stepped = false;
    await act(async () => {
      stepped = view.result.current.goBack();
    });
    expect(stepped).toBe(true);
    await waitFor(() => expect(view.result.current.route).toBe('home'));

    let refused = true;
    await act(async () => {
      refused = view.result.current.goBack();
    });
    expect(refused).toBe(false);
    expect(view.result.current.route).toBe('home');
  });

  it('ignores a back event that arrives while the workspace is still loading', async () => {
    const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));

    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });

    await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
    expect(view.result.current.route).toBe('home');
  });

  it('follows a back event that carries no route state', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.setRoute('herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));

    await act(async () => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    });
    await waitFor(() => expect(view.result.current.route).toBe('home'));
  });
});

describe('feed tag-photo auto-purge effect', () => {
  it('does nothing when the purge window is off', async () => {
    const snapshot = makeCompactSampleSnapshot({
      settings: {
        ...makeCompactSampleSnapshot().settings,
        feedTagPurgeWindowDays: 0,
      },
      feedBatches: [makeFeedBatch()],
    });
    const { adapter } = await bootStore(snapshot);

    await act(async () => {});
    expect(adapter.writes.some((write) => write.startsWith('save:feedBatch'))).toBe(false);
  });

  it('purges an unpurged tag photo once the delay has passed', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const snapshot = makeCompactSampleSnapshot({ feedBatches: [makeFeedBatch()] });
    const adapter = createMemoryStorageAdapter(snapshot);
    const purged: FeedBatch[] = [];
    adapter.saveFeedBatchesBatch = async (batches: FeedBatch[]) => {
      purged.push(...structuredClone(batches));
    };
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(view.result.current.isLoading).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
    });
    vi.useRealTimers();
    await waitFor(() => expect(purged.length).toBeGreaterThan(0), { timeout: 8_000 });
    expect(purged[0].id).toBe('feed-1');
    expect(purged[0].tagPhotoPurgedAtIso).toBeTruthy();
    expect(purged[0].tagPhotoThumbnailDataUrl).toBeUndefined();
  });

  it('skips the purge while the tab is hidden', async () => {
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      value: 'hidden',
    });
    const snapshot = makeCompactSampleSnapshot({ feedBatches: [makeFeedBatch()] });
    const adapter = createMemoryStorageAdapter(snapshot);
    const purged: FeedBatch[] = [];
    adapter.saveFeedBatchesBatch = async (batches: FeedBatch[]) => {
      purged.push(...structuredClone(batches));
    };
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    expect(view.result.current.isLoading).toBe(false);

    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_200);
    });
    vi.useRealTimers();
    expect(purged).toHaveLength(0);
  });
});

describe('small public controls', () => {
  it('opens the growth compare with the chosen animals, or with none', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.openGrowthCompareForAnimals(['seed-rabbit-pgs']);
    });
    expect(view.result.current.preselectedGrowthAnimalIds).toEqual(['seed-rabbit-pgs']);
    expect(view.result.current.route).toBe('growth');

    await act(async () => {
      view.result.current.openGrowthCompareForAnimals([]);
    });
    expect(view.result.current.preselectedGrowthAnimalIds).toBeNull();
  });

  it('dismisses the export canary warning', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.dismissExportCanaryWarning();
    });

    expect(view.result.current.exportCanaryWarning).toBeNull();
  });

  it('clears a live error the keeper has read', async () => {
    const { view, adapter } = await bootStore();
    const snapshot = view.result.current.snapshot!;
    adapter.saveCage = async () => {
      throw new Error('disk detached');
    };

    await act(async () => {
      await view.result.current.saveCage({ ...snapshot.cages[0], label: 'Broken Pen' });
    });
    await waitFor(() => expect(view.result.current.errorMessage).toBeTruthy());

    await act(async () => {
      view.result.current.clearErrorMessage();
    });
    expect(view.result.current.errorMessage).toBeNull();
  });

  it('switches species and clears the selection, twice in a row', async () => {
    const { view } = await bootStore();

    await act(async () => {
      view.result.current.setSelectedAnimalId('seed-rabbit-pgs');
      view.result.current.setPedigreeAnimalId('seed-rabbit-pgs');
    });
    await act(async () => {
      view.result.current.selectSpeciesWorkspace('Goat');
    });
    await waitFor(() => expect(view.result.current.activeSpeciesName).toBe('Goat'));
    expect(view.result.current.selectedAnimalId).toBeNull();
    expect(view.result.current.pedigreeAnimalId).toBeNull();
    expect(view.result.current.route).toBe('dashboard');

    await act(async () => {
      view.result.current.selectSpeciesWorkspace('Goat', 'herd');
    });
    await waitFor(() => expect(view.result.current.route).toBe('herd'));
    expect(view.result.current.activeSpeciesName).toBe('Goat');
  });
});

describe('pedigree depth persistence residual arms', () => {
  it('does not rewrite the remembered preview depth the workspace already holds', async () => {
    const { view, adapter } = await bootStore();

    await act(async () => {
      view.result.current.setPedigreeGenerations(5);
    });
    await waitFor(() =>
      expect(view.result.current.snapshot!.settings.pedigreePreviewGenerations).toBe(5)
    );
    const settingsWritesBefore = adapter.writes.filter((write) => write === 'save:settings').length;

    await act(async () => {
      view.result.current.setPedigreeGenerations(5);
    });

    expect(adapter.writes.filter((write) => write === 'save:settings').length).toBe(
      settingsWritesBefore
    );
  });
});
