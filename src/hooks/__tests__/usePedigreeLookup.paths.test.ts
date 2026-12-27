// @vitest-environment jsdom
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Animal } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import { isOpfsSupported, loadOpfsColdBundle } from '../../storage/opfsStorage';
import {
  loadPedigreeNeighborhoodAction,
  usePedigreeLookup,
  type PedigreeLookupDeps,
} from '../workspaceStore/usePedigreeLookup';

vi.mock('../../storage/opfsStorage', () => ({
  isOpfsSupported: vi.fn(() => true),
  loadOpfsColdBundle: vi.fn(async () => null),
}));

function createDeps(animals: Animal[]) {
  const ancestorCache = new Map<string, Animal>();
  const loadedArchiveKeys = new Set<string>();
  const deps: PedigreeLookupDeps = {
    snapshotRef: { current: { ...makeEmptySnapshot(), animals } },
    adapterRef: { current: null },
    ancestorCacheRef: { current: ancestorCache },
    loadedColdKeysRef: { current: loadedArchiveKeys },
  };
  return { deps, ancestorCache, loadedArchiveKeys };
}

beforeEach(() => {
  vi.mocked(isOpfsSupported).mockReturnValue(true);
  vi.mocked(loadOpfsColdBundle).mockReset();
  vi.mocked(loadOpfsColdBundle).mockResolvedValue(null);
});

describe('pedigree lookup path edges', () => {
  it('skips a root that another root already scheduled as a parent', async () => {
    const sire = makeAnimal('sire', { name: 'sire' });
    const dam = makeAnimal('dam', { name: 'dam' });
    const child = makeAnimal('child', { name: 'child', sireId: 'sire', damId: 'dam' });
    const { deps } = createDeps([sire, dam, child]);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['child', 'sire'], 1);

    expect(rows.map((a) => a.id).sort()).toEqual(['child', 'dam', 'sire']);
  });

  it('walks cached parents without re-adding a parent queued twice and follows grand-parents', async () => {
    const granddam = makeAnimal('granddam', { name: 'granddam' });
    const grandsire = makeAnimal('grandsire', { name: 'grandsire' });
    const parent = makeAnimal('parent', {
      name: 'parent',
      sireId: 'grandsire',
      damId: 'granddam',
    });
    const dam = makeAnimal('dam', { name: 'dam' });
    const childA = makeAnimal('child-a', {
      name: 'child-a',
      sireId: 'parent',
      damId: 'dam',
    });
    const childB = makeAnimal('child-b', { name: 'child-b', sireId: 'parent' });
    const { deps, ancestorCache } = createDeps([childA, childB]);
    ancestorCache.set('parent', parent);
    ancestorCache.set('dam', dam);
    ancestorCache.set('grandsire', grandsire);
    ancestorCache.set('granddam', granddam);

    const rows = await loadPedigreeNeighborhoodAction(deps, ['child-a', 'child-b'], 2);

    expect(rows.map((a) => a.id).sort()).toEqual([
      'child-a',
      'child-b',
      'dam',
      'granddam',
      'grandsire',
      'parent',
    ]);
  });

  it('replaces cached entries from a hydrated archive and trims the cache to its limit', async () => {
    const archived = [
      makeAnimal('arch-0'),
      makeAnimal('dupe', { name: 'dupe archive copy' }),
      ...Array.from({ length: 257 }, (_, index) => makeAnimal(`arch-${index + 1}`)),
    ];
    vi.mocked(loadOpfsColdBundle).mockResolvedValueOnce({
      unpacked: { animals: archived },
    } as unknown as Awaited<ReturnType<typeof loadOpfsColdBundle>>);
    const stub = makeAnimal('stub', {
      name: 'stub',
      sireId: 'missing',
      offloadedColdKey: 'arc-trim',
    });
    const { deps, ancestorCache, loadedArchiveKeys } = createDeps([stub]);
    ancestorCache.set('dupe', makeAnimal('dupe', { name: 'old copy' }));

    const rows = await loadPedigreeNeighborhoodAction(deps, ['stub'], 1);

    expect(rows.map((a) => a.id)).toEqual(['stub']);
    expect(loadedArchiveKeys.has('arc-trim')).toBe(true);
    expect(ancestorCache.size).toBe(256);
  });

  it('exposes the lookup actions through the hook wrapper', async () => {
    const animal = makeAnimal('a1');
    const { deps } = createDeps([animal]);
    const { result } = renderHook(() => usePedigreeLookup(deps));

    const rows = await result.current.loadPedigreeNeighborhood(['a1'], 0);
    const branches = await result.current.checkPedigreeBranchesHaveAncestors(['a1']);

    expect(rows.map((a) => a.id)).toEqual(['a1']);
    expect(branches).toEqual({ a1: false });
  });

  it('trims the cache when a recursive adapter returns more ancestors than its limit', async () => {
    const rows = Array.from({ length: 258 }, (_, index) => makeAnimal(`row-${index}`));
    const { deps, ancestorCache } = createDeps([]);
    deps.adapterRef.current = {
      queryPedigreeNeighborhood: vi.fn(async () => rows),
    };

    const found = await loadPedigreeNeighborhoodAction(deps, ['root'], 1);

    expect(found).toHaveLength(258);
    expect(ancestorCache.size).toBe(256);
  });
});
