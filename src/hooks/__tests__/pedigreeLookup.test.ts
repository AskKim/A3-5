import { describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { loadOpfsHerdArchive } from '../../storage/opfsStorage';
import {
  checkPedigreeBranchesHaveAncestorsAction,
  loadPedigreeNeighborhoodAction,
  type PedigreeLookupDeps,
} from '../workspaceStore/usePedigreeLookup';

vi.mock('../../storage/opfsStorage', () => ({
  isOpfsSupported: () => true,
  loadOpfsHerdArchive: vi.fn(async () => null),
}));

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

  it('fills a parent the snapshot lost from the ancestor cache, one generation down', async () => {
    const granddam = makeAnimal('granddam', { name: 'granddam' });
    const sire = makeAnimal('sire', { name: 'sire', damId: 'granddam' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire' });
    const { deps, ancestorCache } = createDeps([child]);
    ancestorCache.set('sire', sire);
    ancestorCache.set('granddam', granddam);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['child'], 2);

    expect(rows.map((a) => a.id).sort()).toEqual(['child', 'granddam', 'sire']);
    // The walk refreshes the least-recently-used order, so the parent is now the freshest entry.
    expect(Array.from(ancestorCache.keys()).at(-1)).toBe('granddam');
  });

  it('reads an offloaded archive once and caches the ancestors it returns', async () => {
    const stub = makeAnimal('stub', {
      name: 'stub',
      sireId: 'archived-sire',
      offloadedArchiveKey: 'arc-1',
    });
    const archivedSire = makeAnimal('archived-sire', { name: 'archived sire' });
    const load = vi.mocked(loadOpfsHerdArchive);
    load.mockResolvedValue({
      unpacked: { animals: [archivedSire] },
    } as unknown as Awaited<ReturnType<typeof loadOpfsHerdArchive>>);
    const { deps, ancestorCache, loadedArchiveKeys } = createDeps([stub]);

    const first = await loadPedigreeNeighborhoodAction(deps, ['stub'], 1);
    expect(first.map((a) => a.id).sort()).toEqual(['archived-sire', 'stub']);
    expect(loadedArchiveKeys.has('arc-1')).toBe(true);
    expect(ancestorCache.has('archived-sire')).toBe(true);

    await loadPedigreeNeighborhoodAction(deps, ['stub'], 1);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('keeps the stub usable when the archive read fails', async () => {
    const stub = makeAnimal('stub', { name: 'stub', sireId: 'missing', offloadedArchiveKey: 'arc-2' });
    vi.mocked(loadOpfsHerdArchive).mockRejectedValueOnce(new Error('zip gone'));
    const { deps } = createDeps([stub]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['stub'], 1);

    expect(rows.map((a) => a.id)).toEqual(['stub']);
  });

  it('walks the snapshot when the adapter has no recursive read', async () => {
    const parent = makeAnimal('sire', { name: 'sire' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire' });
    const { deps } = createDeps([parent, child]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['child'], 1);

    expect(rows.map((a) => a.id).sort()).toEqual(['child', 'sire']);
  });
});
