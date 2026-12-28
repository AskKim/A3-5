/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * Saving an animal with a sample Sire or Dam tags it sample-managed. Built-in sample animals keep
 * their marker through edit and save.
 */

import { describe, expect, it, vi } from 'vitest';
import type { AnimalSaveDraft } from '../../domain/animalConflicts';
import {
  collectSampleManagedAnimalIds,
  isSampleTestingId,
  type Animal,
  type WorkspaceSnapshot,
} from '../../domain/models';
import { saveAnimalAction, type AnimalsCrudDeps } from '../workspaceStore/useAnimalsCrud';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';

const draft = {
  name: 'New Kit',
  tattoo: 'K1',
  species: 'Rabbit',
  sex: 'Female',
  sireId: '',
  damId: '',
} as unknown as AnimalSaveDraft;

function makeDeps(animals: Animal[]) {
  const snapshot: WorkspaceSnapshot = makeEmptySnapshot({
    speciesProfiles: [makeSpeciesProfile('Rabbit')],
    animals,
  });
  const deps: AnimalsCrudDeps = {
    enqueueStoreMutation: vi.fn(async (task: () => Promise<unknown>) => task()) as never,
    snapshotRef: { current: snapshot },
    fallbackSnapshot: null,
    adapter: {
      saveAnimal: vi.fn(async () => undefined),
      saveAnimalPhotosBatch: vi.fn(async () => undefined),
      saveAnimalsBatch: vi.fn(async () => undefined),
      saveBreeding: vi.fn(async () => undefined),
      deleteAnimalsBatch: vi.fn(async () => undefined),
      replaceAnimalsWithStubsBatch: vi.fn(async () => undefined),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-02-01T00:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    reloadFromAdapterSilently: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    rememberPhoto: vi.fn(),
    forgetPhoto: vi.fn(),
    saveSafetyRollingBackup: vi.fn(async () => undefined),
    selectedAnimalId: null,
    pedigreeAnimalId: null,
    clearSelectedAnimal: vi.fn(),
    clearPedigreeAnimal: vi.fn(),
    isOpfsSupported: vi.fn(() => false),
    getOffloadAnimals: vi.fn(() => null),
  };
  return deps;
}

function savedAnimal(deps: AnimalsCrudDeps): Animal {
  return (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Animal;
}

describe('saveAnimalAction sample-managed tagging', () => {
  const seedSire = makeAnimal('seed-sire', { sex: 'Male' });
  const keeperBuck = makeAnimal('keeper-buck', { sex: 'Male' });

  it('tags a new animal sample-managed when its sire is a sample animal', async () => {
    const deps = makeDeps([seedSire, keeperBuck]);
    await saveAnimalAction(deps, { ...draft, sireId: 'seed-sire' });
    const saved = savedAnimal(deps);
    expect(saved.sireId).toBe('seed-sire');
    expect(collectSampleManagedAnimalIds([seedSire, saved]).has(saved.id)).toBe(true);
  });

  it('does not tag a new animal when both parents are keeper animals', async () => {
    const deps = makeDeps([seedSire, keeperBuck]);
    await saveAnimalAction(deps, { ...draft, sireId: 'keeper-buck' });
    const saved = savedAnimal(deps);
    expect(collectSampleManagedAnimalIds([seedSire, keeperBuck, saved]).has(saved.id)).toBe(false);
  });

  it('tags an edited keeper animal when a sample animal is chosen as parent', async () => {
    const child = makeAnimal('kid-1', { id: 'kid-1', sex: 'Female' });
    const deps = makeDeps([seedSire, child]);
    await saveAnimalAction(deps, { ...draft, id: 'kid-1', damId: 'seed-sire' });
    const saved = savedAnimal(deps);
    expect(saved.damId).toBe('seed-sire');
    expect(collectSampleManagedAnimalIds([seedSire, saved]).has('kid-1')).toBe(true);
  });

  it('keeps the sample marker on a built-in sample animal through edit and save', async () => {
    const deps = makeDeps([seedSire]);
    await saveAnimalAction(deps, {
      ...draft,
      id: 'seed-sire',
      name: 'Renamed Sample Buck',
      sex: 'Male',
    });
    const saved = savedAnimal(deps);
    expect(saved.id).toBe('seed-sire');
    expect(isSampleTestingId(saved.id)).toBe(true);
  });

  it('tags a linked child when a sample animal is saved as its parent', async () => {
    const child = makeAnimal('kid-2', { sex: 'Female' });
    const deps = makeDeps([seedSire, child]);
    await saveAnimalAction(
      deps,
      { ...draft, id: 'seed-sire', sex: 'Male' },
      { childId: 'kid-2', asSire: true }
    );
    const calls = (deps.adapter.saveAnimal as unknown as ReturnType<typeof vi.fn>).mock.calls;
    const updatedChild = calls.map((c) => c[0] as Animal).find((a) => a.id === 'kid-2');
    expect(updatedChild?.sireId).toBe('seed-sire');
    expect(
      collectSampleManagedAnimalIds([seedSire, updatedChild as Animal]).has('kid-2')
    ).toBe(true);
  });
});
