// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Removing a species or moving animals between species rewrites which profile
 * every animal belongs to. The store refuses the dangerous cases — a species that still holds records,
 * the last species left — and has to move the breeder off a screen that just lost its species.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * `deleteSpeciesProfile` and `migrateAnimalsSpecies` in `useWorkspaceStore` (this file).
 *
 * Removal is guarded twice before it writes: a species that still owns records is refused with a
 * count, and the last remaining profile is refused outright. A permitted removal takes a safety
 * snapshot, clears a pinned landing species, reloads, and moves the active species and route when the
 * removed species was open. Migration takes the same safety snapshot, delegates the rewrite to
 * `domain/speciesMigration`, records the field-level outbox operations and clears any selected animal
 * that moved. Both run through the mounted store on the memory adapter.
 */

import 'fake-indexeddb/auto';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { SpeciesProfile } from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import { useWorkspaceStore } from '../useWorkspaceStore';
import { createMemoryStorageAdapter } from './support/memoryStorageAdapter';

const mountedViews: Array<{ unmount: () => void }> = [];

afterEach(async () => {
  await act(async () => {
    for (const view of mountedViews.splice(0)) view.unmount();
  });
});

async function bootStore(snapshotOverrides = {}) {
  const adapter = createMemoryStorageAdapter(makeEmptySnapshot(snapshotOverrides));
  const view = renderHook(() => useWorkspaceStore({ storageAdapter: adapter }));
  mountedViews.push(view);
  await waitFor(() => expect(view.result.current.isLoading).toBe(false), { timeout: 10_000 });
  await waitFor(() => expect(view.result.current.snapshot).not.toBeNull(), { timeout: 10_000 });
  return { view, adapter };
}

function speciesNamed(name: string): SpeciesProfile {
  return makeSpeciesProfile(name);
}

describe('Removing a species profile', () => {
  it('refuses a species that still holds records and counts them', async () => {
    const { view } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Goat')],
      animals: [makeAnimal('animal-1', { species: 'Goat' })],
    });

    await act(async () => {
      await view.result.current.deleteSpeciesProfile(speciesNamed('Goat'));
    });

    expect(view.result.current.snapshot?.speciesProfiles.map((p) => p.name)).toEqual([
      'Rabbit',
      'Goat',
    ]);
    expect(view.result.current.statusMessage).toBe(
      'Only empty species can be fully removed (Goat still has 1 record).'
    );
  });

  it('refuses to remove the last remaining species', async () => {
    const { view } = await bootStore({ speciesProfiles: [speciesNamed('Rabbit')] });

    await act(async () => {
      await view.result.current.deleteSpeciesProfile(speciesNamed('Rabbit'));
    });

    expect(view.result.current.snapshot?.speciesProfiles).toHaveLength(1);
    expect(view.result.current.statusMessage).toBe(
      'At least one species must stay in this app.'
    );
  });

  it('removes an empty species and moves the breeder to another one', async () => {
    const { view } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Sheep')],
    });
    expect(view.result.current.activeSpeciesName).toBe('Rabbit');

    await act(async () => {
      await view.result.current.deleteSpeciesProfile(speciesNamed('Rabbit'));
    });

    expect(view.result.current.snapshot?.speciesProfiles.map((p) => p.name)).toEqual(['Sheep']);
    expect(view.result.current.activeSpeciesName).toBe('Sheep');
    expect(view.result.current.route).toBe('home');
    expect(view.result.current.statusMessage).toBe('Rabbit removed from configured species.');
  });

  it('reports a refused species delete', async () => {
    const { view, adapter } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Goat')],
    });
    const original = adapter.deleteSpeciesProfile;
    adapter.deleteSpeciesProfile = async () => {
      throw new Error('row locked');
    };

    await act(async () => {
      await view.result.current.deleteSpeciesProfile(speciesNamed('Goat'));
    });

    adapter.deleteSpeciesProfile = original;
    expect(view.result.current.errorMessage).toBe(
      'Could not remove Goat species. Your last saved records are unchanged. Try again.'
    );
    expect(view.result.current.snapshot?.speciesProfiles.map((p) => p.name)).toContain('Goat');
  });
});

describe('Migrating animals between species', () => {
  it('moves the chosen animals and reports the count', async () => {
    const { view } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Sheep')],
      animals: [makeAnimal('animal-1'), makeAnimal('animal-2'), makeAnimal('animal-3')],
    });

    let result = null as { animalsMigrated: number; targetSpecies: string } | null;
    await act(async () => {
      result = await view.result.current.migrateAnimalsSpecies(
        ['animal-1', 'animal-2'],
        'Sheep'
      );
    });

    expect(result?.animalsMigrated).toBe(2);
    expect(result?.targetSpecies).toBe('Sheep');
    const byId = new Map(
      (view.result.current.snapshot?.animals ?? []).map((a) => [a.id, a.species])
    );
    expect(byId.get('animal-1')).toBe('Sheep');
    expect(byId.get('animal-2')).toBe('Sheep');
    expect(byId.get('animal-3')).toBe('Rabbit');
    expect(view.result.current.statusMessage).toBe('Moved 2 animals to Sheep.');
  });

  it('does nothing when asked to migrate no animals and not a whole species', async () => {
    const { view, adapter } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Sheep')],
      animals: [makeAnimal('animal-1')],
    });
    const before = await adapter.loadSnapshot();

    let result: unknown = 'not-called';
    await act(async () => {
      result = await view.result.current.migrateAnimalsSpecies([], 'Sheep');
    });

    expect(result).toBeNull();
    expect(await adapter.loadSnapshot()).toEqual(before);
  });

  it('reports a failed migration and leaves the animals where they were', async () => {
    const { view, adapter } = await bootStore({
      speciesProfiles: [speciesNamed('Rabbit'), speciesNamed('Sheep')],
      animals: [makeAnimal('animal-1')],
    });
    const original = adapter.replaceSnapshot;
    adapter.replaceSnapshot = async () => {
      throw new Error('write failed');
    };

    let result: unknown = 'not-called';
    await act(async () => {
      result = await view.result.current.migrateAnimalsSpecies(['animal-1'], 'Sheep');
    });

    adapter.replaceSnapshot = original;
    expect(result).toBeNull();
    expect(view.result.current.errorMessage).toBe(
      'Could not migrate stock to Sheep. Your last saved records are unchanged. Try again.'
    );
    expect(view.result.current.snapshot?.animals[0].species).toBe('Rabbit');
  });
});
