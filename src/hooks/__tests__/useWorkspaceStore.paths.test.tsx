// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCompactSampleSnapshot } from '../../domain/__tests__/testFixtures';
import { setOpfsRootResolverForTest } from '../../storage/opfsStorage';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

async function bootStore() {
  const adapter = createMemoryStorageAdapter(makeCompactSampleSnapshot());
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  setOpfsRootResolverForTest(null);
});

describe('workspace store small exposed callbacks', () => {
  it('persists a changed pedigree generation depth and dismisses the export canary warning', async () => {
    const { view } = await bootStore();
    const api = () => view.result.current;

    await act(async () => {
      api().setPedigreeGenerations(5);
    });
    await waitFor(() =>
      expect(api().snapshot!.settings.pedigreePreviewGenerations).toBe(5)
    );

    await act(async () => {
      api().dismissExportCanaryWarning();
    });
  });

  it('opens growth compare with a selection and clears it for an empty selection', async () => {
    const { view } = await bootStore();
    const api = () => view.result.current;

    await act(async () => {
      api().openGrowthCompareForAnimals([]);
    });
    await waitFor(() => expect(api().route).toBe('growth'));
    expect(api().preselectedGrowthAnimalIds).toBeNull();

    await act(async () => {
      api().openGrowthCompareForAnimals(['animal-1']);
    });
    await waitFor(() =>
      expect(api().preselectedGrowthAnimalIds).toEqual(['animal-1'])
    );
    expect(api().route).toBe('growth');
  });
});
