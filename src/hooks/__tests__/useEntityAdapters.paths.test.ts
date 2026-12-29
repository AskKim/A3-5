// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * The entity-adapters hook joins the animal, photo and cage facades. These cases invoke each
 * facade callback and wrapper, including optional adapter methods and selection clearing on delete.
 */
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, AnimalPhoto, BreedingRecord } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import type { EntityAdaptersStoragePort } from '../workspaceStore/entityAdaptersDeps';
import { useEntityAdapters } from '../workspaceStore/useEntityAdapters';

const TS = '2026-02-03T00:00:00.000Z';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makePhoto(id: string, animalId: string): AnimalPhoto {
  return {
    id,
    species: 'Rabbit',
    animalId,
    isPrimary: true,
    sortOrder: 0,
    caption: '',
    originalFileName: `${id}.jpg`,
    mimeType: 'image/jpeg',
    width: 100,
    height: 100,
    originalBytes: 1000,
    storedBytes: 400,
    thumbnailDataUrl: 'data:image/jpeg;base64,thumb',
    dataUrl: 'data:image/jpeg;base64,full',
    createdAt: TS,
    updatedAt: TS,
  };
}

function makeBreeding(): BreedingRecord {
  return {
    id: 'b1',
    species: 'Rabbit',
    sireId: 'a1',
    damId: 'a2',
    sireName: 'Sire',
    damName: 'Dam',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-02-01',
    actualBirthDateIso: '',
    projectedCoiPercent: 0,
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    status: 'Bred',
    notes: '',
    createdAt: TS,
    updatedAt: TS,
  };
}

function createHarness() {
  const animal = makeAnimal('a1', { name: 'A1', _rev: 1 });
  const snapshot = {
    ...makeEmptySnapshot(),
    animals: [animal],
    animalPhotos: [makePhoto('p1', 'a1')],
    cages: [],
  };
  const calls: string[] = [];
  const adapter: EntityAdaptersStoragePort = {
    saveAnimal: vi.fn(async () => {
      calls.push('saveAnimal');
    }),
    saveAnimalPhotosBatch: vi.fn(async () => {
      calls.push('saveAnimalPhotosBatch');
    }),
    saveAnimalsBatch: vi.fn(async () => {
      calls.push('saveAnimalsBatch');
    }),
    saveBreeding: vi.fn(async () => {
      calls.push('saveBreeding');
    }),
    deleteAnimalsBatch: vi.fn(async () => {
      calls.push('deleteAnimalsBatch');
    }),
    replaceAnimalsWithStubsBatch: vi.fn(async () => {
      calls.push('replaceAnimalsWithStubsBatch');
    }),
    deleteAnimalPhotosBatch: vi.fn(async () => {
      calls.push('deleteAnimalPhotosBatch');
    }),
    syncFromPersistedStorageIfStale: vi.fn(async () => {
      calls.push('syncFromPersistedStorageIfStale');
      return true;
    }),
    saveAnimalPhoto: vi.fn(async () => {
      calls.push('saveAnimalPhoto');
    }),
    deleteAnimalPhoto: vi.fn(async () => {
      calls.push('deleteAnimalPhoto');
    }),
    saveCage: vi.fn(async () => {
      calls.push('saveCage');
    }),
    deleteCage: vi.fn(async () => {
      calls.push('deleteCage');
    }),
  };
  const setSelectedAnimalId = vi.fn();
  const setPedigreeAnimalId = vi.fn();
  const deps = {
    enqueueStoreMutation: async <T,>(task: () => Promise<T>) => task(),
    snapshotRef: { current: snapshot },
    deviceId: 'device-1',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => TS,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter: vi.fn(async () => {}),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    adapterRef: { current: adapter },
    snapshot,
    reloadFromAdapterSilently: vi.fn(async () => {}),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => {}),
    selectedAnimalId: 'a1',
    pedigreeAnimalId: 'a1',
    setSelectedAnimalId,
    setPedigreeAnimalId,
    isOpfsSupported: () => false,
    getOffloadAnimals: () => null,
  };
  const view = renderHook(() => useEntityAdapters(deps));
  return { view, deps, adapter, animal, snapshot, calls, setSelectedAnimalId, setPedigreeAnimalId };
}

describe('useEntityAdapters facade paths', () => {
  it('forwards every animals and photos facade method to the live adapter', async () => {
    const h = createHarness();
    const api = h.view.result.current;
    const photo = makePhoto('p1', 'a1');

    await api.animalsCrudAdapter.saveAnimal(h.animal);
    await api.animalsCrudAdapter.saveAnimalPhotosBatch([photo]);
    await api.animalsCrudAdapter.saveAnimalsBatch([h.animal]);
    await api.animalsCrudAdapter.saveBreeding(makeBreeding());
    await api.animalsCrudAdapter.deleteAnimalsBatch(['a1']);
    await api.animalsCrudAdapter.replaceAnimalsWithStubsBatch([h.animal]);
    await api.animalsCrudAdapter.deleteAnimalPhotosBatch?.(['p1']);
    await expect(api.animalsCrudAdapter.syncFromPersistedStorageIfStale?.()).resolves.toBe(true);
    await api.photoMutationAdapter.saveAnimalPhotosBatch([photo]);
    await api.photoMutationAdapter.saveAnimalPhoto(photo);
    await api.photoMutationAdapter.deleteAnimalPhoto('p1');

    expect(h.calls).toEqual([
      'saveAnimal',
      'saveAnimalPhotosBatch',
      'saveAnimalsBatch',
      'saveBreeding',
      'deleteAnimalsBatch',
      'replaceAnimalsWithStubsBatch',
      'deleteAnimalPhotosBatch',
      'syncFromPersistedStorageIfStale',
      'saveAnimalPhotosBatch',
      'saveAnimalPhoto',
      'deleteAnimalPhoto',
    ]);
    expect(api.entityCrudPorts.fallbackSnapshot()).toBe(h.snapshot);
  });

  it('resolves optional adapter methods when the adapter omits them', async () => {
    const h = createHarness();
    const api = h.view.result.current;
    const adapter = h.adapter;
    delete adapter.deleteAnimalPhotosBatch;
    delete adapter.syncFromPersistedStorageIfStale;

    await expect(api.animalsCrudAdapter.deleteAnimalPhotosBatch?.(['p1'])).resolves.toBeUndefined();
    await expect(api.animalsCrudAdapter.syncFromPersistedStorageIfStale?.()).resolves.toBe(false);
  });

  it('runs the conflict and cage wrapper callbacks', async () => {
    const h = createHarness();
    const api = h.view.result.current;

    await api.ignoreAnimalConflicts('a1', []);
    await api.restoreAnimalConflictAlert('missing');
    await expect(api.assignAnimalToCage('missing', 'Row B')).resolves.toBe(false);
  });

  it('clears selected and pedigree selections when a deleted animal held them', async () => {
    const h = createHarness();

    await expect(h.view.result.current.deleteAnimalsBatch(['a1'])).resolves.toBe(true);

    expect(h.setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(h.setPedigreeAnimalId).toHaveBeenCalledWith(null);
    expect(h.adapter.replaceAnimalsWithStubsBatch).toHaveBeenCalled();
  });
});
