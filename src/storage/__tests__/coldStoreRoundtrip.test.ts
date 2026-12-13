/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Proves an offloaded animal still loads from the cold store, and its pedigree
 * still finds an ancestor that lives inside the bundle.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `cold-store-roundtrip` (`src/storage/__tests__/coldStoreRoundtrip.test.ts`).
 *
 * The rename moved the namespace to `/cold`, the column to `offloaded_cold_key`, the bundle suffix to
 * `.cold.zip` and the format tag to `pedigree-cold-store-cohort-v1`. A rename that quietly loses an
 * ancestor is a data bug wearing a new name, so this suite runs the real builder, the real OPFS
 * writer and the real pedigree walk — no module mocks — and asserts the offloaded grandsire comes
 * back into the pedigree:
 *
 * 1. foal A → sire B → grandsire D;
 * 2. offload B and D, so A keeps a B stub (carrying `offloaded_cold_key`) and D leaves the workspace;
 * 3. save the bundle into the in-memory OPFS tree and load it back from the cold store;
 * 4. walk A's pedigree and expect D, which exists only inside the bundle, to resolve.
 *
 * The stub keeps `archived: true` throughout: record state and storage are two different facts.
 */
import { afterEach, describe, expect, it } from 'vitest';
import { buildColdStoreBundle } from '../../domain/backupVault';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { Animal } from '../../domain/models';
import {
  loadPedigreeNeighborhoodAction,
  type PedigreeLookupDeps,
} from '../../hooks/workspaceStore/usePedigreeLookup';
import { createInMemoryOpfsMock } from './support/inMemoryOpfs';
import {
  isOpfsSupported,
  listOpfsColdBundles,
  loadOpfsColdBundle,
  saveOpfsColdBundle,
  setOpfsRootResolverForTest,
} from '../opfsStorage';

afterEach(() => {
  setOpfsRootResolverForTest(null);
});

const ids = (animals: Animal[]): string[] => animals.map((animal) => animal.id).sort();

describe('cold-store-roundtrip', () => {
  it('loads an offloaded animal from the cold store and resolves its pedigree ancestor', async () => {
    const grandsire = makeAnimal('D', { name: 'Grandsire', status: 'Archived', archived: true });
    const sire = makeAnimal('B', { name: 'Sire', sireId: 'D', status: 'Archived', archived: true });
    const foal = makeAnimal('A', { name: 'Foal', sireId: 'B' });
    const snapshot = makeEmptySnapshot({ animals: [foal, sire, grandsire] });

    const bundle = buildColdStoreBundle(snapshot, ['B', 'D']);
    expect(bundle.coldKey.startsWith('cold-')).toBe(true);
    expect(bundle.fileName.endsWith('.cold.zip')).toBe(true);

    const mock = createInMemoryOpfsMock();
    setOpfsRootResolverForTest(async () => mock.rootHandle);
    expect(isOpfsSupported()).toBe(true);
    await saveOpfsColdBundle(bundle.indexEntry, bundle.zipBytes);

    const listed = await listOpfsColdBundles();
    expect(listed.map((entry) => entry.coldKey)).toEqual([bundle.coldKey]);

    const loaded = await loadOpfsColdBundle(bundle.coldKey, snapshot.settings);
    expect(ids(loaded?.unpacked.animals ?? [])).toEqual(['B', 'D']);
    expect(loaded?.unpacked.animals.find((animal) => animal.id === 'B')?.sireId).toBe('D');

    // The workspace after the offload: the foal plus a cold-store stub for each referenced ancestor.
    const after = bundle.nextActiveSnapshot;
    expect(ids(after.animals)).toEqual(['A', 'B', 'D']);
    const stub = after.animals.find((animal) => animal.id === 'B');
    expect(stub?.offloadedColdKey).toBe(bundle.coldKey);
    expect(stub?.sireId).toBe('D');
    expect(stub?.archived).toBe(true);

    // A restored workspace can hold the sire stub without the grandsire row: the stub is what a
    // backup kept, so B's parent D exists only inside the bundle and must come back from the cold
    // store for the pedigree to resolve.
    const sparse = { ...after, animals: after.animals.filter((animal) => animal.id !== 'D') };

    const deps: PedigreeLookupDeps = {
      snapshotRef: { current: sparse },
      adapterRef: { current: null },
      ancestorCacheRef: { current: new Map() },
      loadedColdKeysRef: { current: new Set() },
    };
    const resolved = await loadPedigreeNeighborhoodAction(deps, ['A'], 2);
    expect(ids(resolved)).toEqual(['A', 'B', 'D']);
    expect(resolved.find((animal) => animal.id === 'D')?.name).toBe('Grandsire');
  });
});
