import { describe, expect, it, vi } from 'vitest';
import type { Animal, CareLog } from '../../domain/models';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  addCareLogAction,
  type CareLogActionDeps,
  type CareLogAdapterPort,
} from '../workspaceStore/useCareLogActions';
import { logBreedingAction, type BreedingDeps } from '../workspaceStore/useBreeding';

function careHarness() {
  const animal = makeAnimal('animal-1', {
    name: 'Bramble',
    species: 'Rabbit',
    weightGrams: 2000,
    _rev: 1,
  });
  const snapshot = makeEmptySnapshot({ animals: [animal], careLogs: [] });
  const saveCareLog = vi.fn(async () => undefined);
  const saveAnimal = vi.fn(async () => undefined);
  const saveCareLogWithAnimal = vi.fn(async () => undefined);
  const adapter = {
    saveCareLog,
    saveAnimal,
    saveCareLogWithAnimal,
    deleteCareLog: vi.fn(async () => undefined),
  } as unknown as CareLogAdapterPort;
  const recordOutboxOps = vi.fn(async () => undefined);
  const reloadFromAdapter = vi.fn(async (_patch?: unknown) => undefined);
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  let counter = 0;
  const deps: CareLogActionDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    snapshot,
    adapterRef: { current: adapter },
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
  const draft: Omit<CareLog, 'id' | 'createdAt' | 'updatedAt'> = {
    species: 'Rabbit',
    animalId: 'animal-1',
    dateIso: '2026-12-16',
    type: 'Weight Check',
    title: 'Full-storage weigh',
    weightGrams: 2608,
    showLegEarned: false,
    notes: 'Weighed with storage filled',
  };
  return {
    deps,
    draft,
    saveCareLog,
    saveAnimal,
    saveCareLogWithAnimal,
    reloadFromAdapter,
    recordOutboxOps,
    notify,
    reportPersistenceFailure,
  };
}

function breedingHarness() {
  const sire = makeAnimal('sire-1', {
    name: 'Hazel',
    species: 'Rabbit',
    sex: 'Male',
    tattoo: 'J8-2',
    _rev: 1,
  });
  const dam = makeAnimal('dam-1', {
    name: 'Bramble',
    species: 'Rabbit',
    sex: 'Female',
    tattoo: 'J8-1',
    _rev: 1,
  });
  const snapshot = makeEmptySnapshot({ animals: [sire, dam], breedings: [], tasks: [] });
  const saveAnimalsBatch = vi.fn(async () => undefined);
  const saveBreeding = vi.fn(async () => undefined);
  const saveTasksBatch = vi.fn(async () => undefined);
  const saveBreedingWithTasks = vi.fn(async () => undefined);
  const adapter = {
    saveAnimalsBatch,
    saveBreeding,
    saveTasksBatch,
    saveBreedingWithTasks,
    saveTask: vi.fn(async () => undefined),
    deleteTasksBatch: vi.fn(async () => undefined),
    deleteBreeding: vi.fn(async () => undefined),
  };
  const reloadFromAdapter = vi.fn(async (_patch?: unknown) => undefined);
  const notify = vi.fn();
  let counter = 0;
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: async (task) => task(),
    adapter,
    deviceId: 'device-test',
    nextEntityRev: (_entityUuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => {
      counter += 1;
      return counter;
    },
    nowIsoUtc: () => '2026-12-16T10:00:00.000Z',
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter,
    notify,
    reportPersistenceFailure: vi.fn(),
    isOnline: () => false,
    setPendingCalendarSync: vi.fn(),
  };
  return {
    deps,
    sire,
    dam,
    adapter,
    saveAnimalsBatch,
    saveBreeding,
    saveTasksBatch,
    saveBreedingWithTasks,
    reloadFromAdapter,
    notify,
  };
}

describe('word for word save with one database write on a loaded store', () => {
  it('saves the weigh-in and the animal weight in one bundle write and patches the snapshot', async () => {
    const h = careHarness();

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(true);

    expect(h.saveCareLogWithAnimal).toHaveBeenCalledTimes(1);
    expect(h.saveCareLog).not.toHaveBeenCalled();
    expect(h.saveAnimal).not.toHaveBeenCalled();
    const [log, animal] = h.saveCareLogWithAnimal.mock.calls[0] as unknown as [CareLog, Animal];
    expect(log).toMatchObject({
      animalId: 'animal-1',
      type: 'Weight Check',
      title: 'Full-storage weigh',
      weightGrams: 2608,
      notes: 'Weighed with storage filled',
    });
    expect(animal).toMatchObject({ id: 'animal-1', weightGrams: 2608, _rev: 2 });
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledWith({
      careLogs: [log],
      animals: [animal],
    });
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Weight Check logged.');
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('saves the pairing, quick parents and cascaded chores in one bundle write and patches the snapshot', async () => {
    const h = breedingHarness();

    const ok = await logBreedingAction(h.deps, {
      sire: h.sire,
      dam: h.dam,
      bredDateIso: '2026-12-16',
      status: 'Bred',
      notes: 'Full-storage pairing',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    expect(h.saveBreedingWithTasks).toHaveBeenCalledTimes(1);
    expect(h.saveBreeding).not.toHaveBeenCalled();
    expect(h.saveTasksBatch).not.toHaveBeenCalled();
    expect(h.saveAnimalsBatch).not.toHaveBeenCalled();
    const [breeding, animals, tasks] = h.saveBreedingWithTasks.mock.calls[0] as unknown as [
      Record<string, unknown>,
      Animal[],
      Array<Record<string, unknown>>,
    ];
    expect(breeding).toMatchObject({
      sireId: 'sire-1',
      damId: 'dam-1',
      sireName: 'Hazel',
      damName: 'Bramble',
      notes: 'Full-storage pairing',
      status: 'Bred',
    });
    expect(animals).toEqual([]);
    expect(tasks.length).toBeGreaterThan(0);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledWith({
      animals: [],
      breedings: [breeding],
      tasks,
    });
    expect(h.notify).toHaveBeenCalledWith(expect.stringContaining('Logged Hazel × Bramble'));
  });
});
