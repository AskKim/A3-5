import { describe, expect, it, vi } from 'vitest';
import type { SpeciesProfile } from '../../domain/models';
import { makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  moveItemInOrder,
  moveSpeciesCardAction,
  reorderSpeciesHubBlocksAction,
  type SpeciesOrderingDeps,
} from '../workspaceStore/useSpeciesOrdering';

describe('moveItemInOrder', () => {
  const ids = ['a', 'b', 'c', 'd'];

  it('moves one step up and one step down', () => {
    expect(moveItemInOrder(ids, 'c', 'up')).toEqual(['a', 'c', 'b', 'd']);
    expect(moveItemInOrder(ids, 'b', 'down')).toEqual(['a', 'c', 'b', 'd']);
  });

  it('moves to the top from anywhere', () => {
    expect(moveItemInOrder(ids, 'd', 'top')).toEqual(['d', 'a', 'b', 'c']);
  });

  it('returns null when the move would change nothing or the item is absent', () => {
    expect(moveItemInOrder(ids, 'a', 'up')).toBeNull();
    expect(moveItemInOrder(ids, 'a', 'top')).toBeNull();
    expect(moveItemInOrder(ids, 'd', 'down')).toBeNull();
    expect(moveItemInOrder(ids, 'zz', 'up')).toBeNull();
  });

  it('does not mutate the input list', () => {
    const source = ['a', 'b', 'c'];
    moveItemInOrder(source, 'c', 'top');
    expect(source).toEqual(['a', 'b', 'c']);
  });
});

function createDeps(profiles: SpeciesProfile[]) {
  const snapshot = makeEmptySnapshot({ speciesProfiles: profiles });
  const savedBatches: SpeciesProfile[][] = [];
  const reloadFromAdapter = vi.fn(async () => {});
  const reportPersistenceFailure = vi.fn();
  const updateSettingsInternal = vi.fn(async () => true);
  const deps: SpeciesOrderingDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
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
  return { deps, snapshot, savedBatches, reloadFromAdapter, reportPersistenceFailure, updateSettingsInternal };
}

describe('moveSpeciesCardAction', () => {
  it('rewrites sortOrder for the whole list and reloads', async () => {
    const goat = makeSpeciesProfile('Goat');
    const h = createDeps([makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep'), goat]);

    await moveSpeciesCardAction(h.deps, goat.id, 'up');

    const saved = h.savedBatches[0];
    expect(saved.map((sp) => sp.name)).toEqual(['Rabbit', 'Goat', 'Sheep']);
    expect(saved.map((sp) => sp.sortOrder)).toEqual([0, 1, 2]);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('reports a rejected batch write and does not reload', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const sheep = makeSpeciesProfile('Sheep');
    const h = createDeps([rabbit, sheep]);
    h.deps.adapterRef.current = {
      saveSpeciesProfilesBatch: async () => {
        throw new Error('quota');
      },
    };

    await moveSpeciesCardAction(h.deps, sheep.id, 'top');

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'reorder species cards',
      expect.any(Error)
    );
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('skips the write when the card is already at the boundary', async () => {
    const rabbit = makeSpeciesProfile('Rabbit');
    const h = createDeps([rabbit, makeSpeciesProfile('Sheep')]);

    await moveSpeciesCardAction(h.deps, rabbit.id, 'up');

    expect(h.savedBatches).toHaveLength(0);
  });
});

describe('reorderSpeciesHubBlocksAction', () => {
  it('stores the normalised order under the lower-cased species key', async () => {
    const h = createDeps([makeSpeciesProfile('Rabbit')]);

    await reorderSpeciesHubBlocksAction(h.deps, '  Rabbit ', ['shows', 'tasks']);

    expect(h.updateSettingsInternal).toHaveBeenCalledTimes(1);
    const [patch, options] = h.updateSettingsInternal.mock.calls[0] as unknown as [
      { speciesHubBlockOrder: Record<string, string[]> },
      { silent?: boolean },
    ];
    expect(patch.speciesHubBlockOrder.rabbit).toEqual([
      'shows',
      'tasks',
      'breedings',
      'cages',
      'feed',
    ]);
    expect(options).toEqual({ silent: true });
  });
});
