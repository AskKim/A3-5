import { describe, expect, it } from 'vitest';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  reconcileActiveSpecies,
  reconcileReloadSelections,
  retainIfPresent,
} from '../workspaceStore/useSnapshotReload';
import {
  reloadFromAdapterAction,
  type ReloadFromAdapterDeps,
} from '../workspaceStore/snapshotReloadActions';
import type { StorageAdapter } from '../../storage/storageAdapter';
import type { WorkspaceSnapshot } from '../../domain/models';

const noSelections = {
  selectedAnimalId: null,
  pedigreeAnimalId: null,
  highlightedTaskId: null,
  activeSpeciesName: 'Rabbit',
};

describe('retainIfPresent', () => {
  it('keeps an id whose record still exists', () => {
    expect(retainIfPresent('a1', new Set(['a1']))).toBe('a1');
  });

  it('clears an id whose record was deleted on another device', () => {
    expect(retainIfPresent('a1', new Set(['a2']))).toBeNull();
  });

  it('leaves an empty selection empty', () => {
    expect(retainIfPresent(null, new Set(['a1']))).toBeNull();
  });
});

describe('reconcileActiveSpecies', () => {
  it('keeps the open species, matching case and padding', () => {
    const fresh = makeEmptySnapshot();
    expect(reconcileActiveSpecies(fresh, 'rabbit')).toBe('rabbit');
  });

  it('opens the first profile when the open species was deleted elsewhere', () => {
    const fresh = makeEmptySnapshot();
    expect(reconcileActiveSpecies(fresh, 'Alpaca')).toBe('Rabbit');
  });

  it('falls back to the default species when there are no profiles at all', () => {
    const fresh = makeEmptySnapshot({ speciesProfiles: [] });
    expect(reconcileActiveSpecies(fresh, 'Alpaca')).toBe(
      fresh.settings.defaultSpecies || 'Alpaca'
    );
  });
});

describe('reloadFromAdapterAction selection reconciliation', () => {
  it('clears gone ids and wrong species on the full reload used by restores', async () => {
    const fresh = makeEmptySnapshot({
      animals: [makeAnimal('a1', { species: 'Rabbit' })],
    });
    let currentSnapshot: WorkspaceSnapshot | null = makeEmptySnapshot();
    let selected: string | null = 'gone-animal';
    let pedigree: string | null = 'a1';
    let highlighted: string | null = 'gone-task';
    let species = 'Alpaca';
    const adapter = { loadSnapshot: async () => fresh } as unknown as StorageAdapter;
    const deps: ReloadFromAdapterDeps = {
      adapterRef: { current: adapter },
      snapshotRef: { current: currentSnapshot },
      pedigreeAncestorCacheRef: { current: new Map() },
      loadedPedigreeArchiveKeysRef: { current: new Set() },
      setSnapshot: (next) => {
        currentSnapshot = typeof next === 'function' ? next(currentSnapshot) : next;
      },
      refreshStorageStatus: () => undefined,
      refreshVaultAndColdStore: async () => undefined,
      setSelectedAnimalId: (next) => {
        selected = typeof next === 'function' ? next(selected) : next;
      },
      setPedigreeAnimalId: (next) => {
        pedigree = typeof next === 'function' ? next(pedigree) : next;
      },
      setHighlightedTaskId: (next) => {
        highlighted = typeof next === 'function' ? next(highlighted) : next;
      },
      setActiveSpeciesName: (next) => {
        species = typeof next === 'function' ? next(species) : next;
      },
    };

    await reloadFromAdapterAction(deps, {
      latestDatabaseEpochRef: { current: 3 },
      lastAppliedDatabaseEpochRef: { current: 0 },
    });

    expect(selected).toBeNull();
    expect(pedigree).toBe('a1');
    expect(highlighted).toBeNull();
    expect(species).toBe('Rabbit');
    expect(currentSnapshot).toBe(fresh);
  });
});

describe('reconcileReloadSelections', () => {
  it('drops every selection whose record vanished in the reload', () => {
    const fresh = makeEmptySnapshot();

    const next = reconcileReloadSelections(fresh, {
      selectedAnimalId: 'a1',
      pedigreeAnimalId: 'a2',
      highlightedTaskId: 't1',
      activeSpeciesName: 'Alpaca',
    });

    expect(next).toEqual(noSelections);
  });

  it('keeps the animal and pedigree selections that survived', () => {
    const fresh = makeEmptySnapshot({ animals: [makeAnimal('a1', { species: 'Sheep' })] });

    const next = reconcileReloadSelections(fresh, {
      selectedAnimalId: 'a1',
      pedigreeAnimalId: 'gone',
      highlightedTaskId: null,
      activeSpeciesName: 'Sheep',
    });

    expect(next.selectedAnimalId).toBe('a1');
    expect(next.pedigreeAnimalId).toBeNull();
    expect(next.activeSpeciesName).toBe('Sheep');
  });
});
