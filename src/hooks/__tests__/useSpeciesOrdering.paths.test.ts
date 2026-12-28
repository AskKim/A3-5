// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  SpeciesProfile,
  WorkspaceSettings,
  WorkspaceSnapshot,
} from '../../domain/models';
import { makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  useSpeciesOrdering,
  type SpeciesOrderingDeps,
} from '../workspaceStore/useSpeciesOrdering';

afterEach(cleanup);

function createDeps(profiles: SpeciesProfile[]) {
  const snapshot = makeEmptySnapshot({ speciesProfiles: profiles });
  const savedBatches: SpeciesProfile[][] = [];
  const reloadFromAdapter = vi.fn(async () => {});
  const reportPersistenceFailure = vi.fn();
  const updateSettingsInternal = vi.fn(
    async (_patch: Partial<WorkspaceSettings>, _options?: { silent?: boolean }) => true
  );
  const deps: SpeciesOrderingDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot as WorkspaceSnapshot | null },
    adapterRef: {
      current: {
        saveSpeciesProfilesBatch: async (next) => {
          savedBatches.push(next);
        },
      },
    },
    reloadFromAdapter,
    reportPersistenceFailure,
    updateSettingsInternal,
  };
  return {
    deps,
    snapshot,
    savedBatches,
    reloadFromAdapter,
    reportPersistenceFailure,
    updateSettingsInternal,
  };
}

describe('useSpeciesOrdering paths', () => {
  it('appends profiles omitted from the requested order after the seen ids', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const sheep = makeSpeciesProfile('Sheep');
    const goat = makeSpeciesProfile('Goat');
    const h = createDeps([rabbit, sheep, goat]);
    const { result } = renderHook(() => useSpeciesOrdering(h.deps));

    await result.current.reorderSpeciesCards([goat.id, 'missing', goat.id]);

    expect(h.savedBatches[0].map((sp) => sp.name)).toEqual(['Goat', 'Rabbit', 'Sheep']);
    expect(h.savedBatches[0].map((sp) => sp.sortOrder)).toEqual([0, 1, 2]);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });

  it('exposes reorder, move-card and hub-block callbacks through the hook', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const sheep = makeSpeciesProfile('Sheep');
    const h = createDeps([rabbit, sheep]);
    const { result } = renderHook(() => useSpeciesOrdering(h.deps));

    await result.current.moveSpeciesCard(sheep.id, 'top');
    expect(h.savedBatches[0].map((sp) => sp.name)).toEqual(['Sheep', 'Rabbit']);

    h.snapshot.settings.speciesHubBlockOrder = {
      rabbit: ['tasks', 'shows', 'breedings', 'cages', 'feed'],
    };
    await result.current.reorderSpeciesHubBlocks(' Rabbit ', ['feed', 'shows']);
    expect(h.updateSettingsInternal).toHaveBeenCalledTimes(1);

    await result.current.moveSpeciesHubBlock(' Rabbit ', 'shows', 'up');
    expect(h.updateSettingsInternal).toHaveBeenCalledTimes(2);
    const patch = h.updateSettingsInternal.mock.calls[1][0];
    expect(patch.speciesHubBlockOrder?.rabbit).toEqual([
      'shows',
      'tasks',
      'breedings',
      'cages',
      'feed',
    ]);
  });

  it('does nothing when the snapshot disappears or the adapter is unavailable', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const h = createDeps([rabbit]);
    const { result } = renderHook(() => useSpeciesOrdering(h.deps));

    h.deps.snapshotRef.current = null;
    await result.current.moveSpeciesCard(rabbit.id, 'down');
    await result.current.reorderSpeciesHubBlocks('Rabbit', ['shows']);
    await result.current.moveSpeciesHubBlock('Rabbit', 'shows', 'down');
    expect(h.savedBatches).toHaveLength(0);
    expect(h.updateSettingsInternal).not.toHaveBeenCalled();

    h.deps.snapshotRef.current = h.snapshot;
    h.deps.adapterRef.current = null;
    await result.current.reorderSpeciesCards([rabbit.id]);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'reorder species cards',
      expect.any(Error)
    );
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('skips a hub-block move that would not change the order', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const h = createDeps([rabbit]);
    h.snapshot.settings.speciesHubBlockOrder = {
      rabbit: ['shows', 'tasks', 'breedings', 'cages', 'feed'],
    };
    const { result } = renderHook(() => useSpeciesOrdering(h.deps));

    await result.current.moveSpeciesHubBlock('Rabbit', 'shows', 'up');

    expect(h.updateSettingsInternal).not.toHaveBeenCalled();
  });
});
