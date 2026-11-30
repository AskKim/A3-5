import { describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  checkPedigreeBranchesHaveAncestorsAction,
  loadPedigreeNeighborhoodAction,
  type PedigreeLookupDeps,
} from '../workspaceStore/usePedigreeLookup';

function createDeps(animals: Animal[], port: PedigreeLookupDeps['adapterRef']['current'] = null) {
  const ancestorCache = new Map<string, Animal>();
  const loadedArchiveKeys = new Set<string>();
  const deps: PedigreeLookupDeps = {
    snapshotRef: { current: { ...makeEmptySnapshot(), animals } },
    adapterRef: { current: port },
    ancestorCacheRef: { current: ancestorCache },
    loadedArchiveKeysRef: { current: loadedArchiveKeys },
  };
  return { deps, ancestorCache, loadedArchiveKeys };
}

describe('checkPedigreeBranchesHaveAncestorsAction', () => {
  it('returns an empty record for blank ids', async () => {
    const { deps } = createDeps([]);
    await expect(checkPedigreeBranchesHaveAncestorsAction(deps, ['', '   '])).resolves.toEqual({});
  });

  it('delegates to the adapter when it can answer in SQL', async () => {
    const query = vi.fn(async (ids: string[]) => Object.fromEntries(ids.map((id) => [id, true])));
    const { deps } = createDeps([], { queryPedigreeBranchAncestorsExist: query });

    const result = await checkPedigreeBranchesHaveAncestorsAction(deps, ['a1']);

    expect(query).toHaveBeenCalledWith(['a1']);
    expect(result).toEqual({ a1: true });
  });

  it('falls back to the in-memory parents and archive keys', async () => {
    const parent = makeAnimal('sire', { name: 'sire' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire' });
    const orphan = makeAnimal('orphan', { name: 'orphan', sireId: 'missing' });
    const offloaded = makeAnimal('offloaded', { name: 'offloaded', offloadedArchiveKey: 'arc-1' });
    const { deps } = createDeps([parent, child, orphan, offloaded]);

    const result = await checkPedigreeBranchesHaveAncestorsAction(deps, [
      'child',
      'orphan',
      'offloaded',
    ]);

    expect(result).toEqual({ child: true, orphan: false, offloaded: true });
  });
});

describe('loadPedigreeNeighborhoodAction', () => {
  it('returns nothing for blank roots', async () => {
    const { deps } = createDeps([]);
    await expect(loadPedigreeNeighborhoodAction(deps, ['  '], 3)).resolves.toEqual([]);
  });

  it('asks the adapter with the depth clamped to eight generations', async () => {
    const query = vi.fn(async () => [makeAnimal('a1')]);
    const { deps } = createDeps([], { queryPedigreeNeighborhood: query });

    const rows = await loadPedigreeNeighborhoodAction(deps, ['a1'], 99);

    expect(query).toHaveBeenCalledWith(['a1'], 8);
    expect(rows.map((a) => a.id)).toEqual(['a1']);
  });

  it('walks the snapshot when the adapter has no recursive read', async () => {
    const parent = makeAnimal('sire', { name: 'sire' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire' });
    const { deps } = createDeps([parent, child]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['child'], 1);

    expect(rows.map((a) => a.id).sort()).toEqual(['child', 'sire']);
  });
});
