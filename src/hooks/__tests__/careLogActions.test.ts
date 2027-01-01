import { afterEach, describe, expect, it, vi } from 'vitest';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../workspaceStore/pendingKeeperAction';
import type { Animal, CareLog, ShowEvent } from '../../domain/models';
import { computeAnimalShowSummary } from '@askkim/pedigree-shows/showResults';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  addCareLogAction,
  commitBenchEntryAction,
  deleteCareLogAction,
  updateCareLogAction,
  type CareLogActionDeps,
  type CareLogAdapterPort,
} from '../workspaceStore/useCareLogActions';

interface HarnessOptions {
  weightGrams?: number;
  showLegEarned?: boolean;
  failSave?: boolean;
  failDelete?: boolean;
  birthDateIso?: string;
  initialAnimalWeightGrams?: number;
  initialLogs?: CareLog[];
}

function createHarness(options: HarnessOptions = {}) {
  const animal = makeAnimal('animal-1', {
    weightGrams: options.initialAnimalWeightGrams ?? 2000,
    legsCount: 1,
    _rev: 1,
    ...(options.birthDateIso ? { birthDateIso: options.birthDateIso } : {}),
  });
  const snapshot = makeEmptySnapshot({
    animals: [animal],
    careLogs: options.initialLogs ?? [],
  });
  const savedLogs: CareLog[] = [];
  const savedAnimals: Animal[] = [];
  const deleted: string[] = [];
  const adapter: CareLogAdapterPort = {
    saveCareLog: async (log) => {
      if (options.failSave) throw new Error('disk full');
      savedLogs.push(log);
    },
    saveAnimal: async (next) => {
      savedAnimals.push(next);
    },
    deleteCareLog: async (id) => {
      if (options.failDelete) throw new Error('delete refused');
      deleted.push(id);
    },
  };
  const recordOutboxOps = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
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
    dateIso: '2026-11-29',
    type: 'Weight Check',
    title: 'Weekly weigh-in',
    weightGrams: options.weightGrams ?? 0,
    showLegEarned: options.showLegEarned ?? false,
    notes: '',
  };
  return {
    deps,
    draft,
    animal,
    savedLogs,
    savedAnimals,
    deleted,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('addCareLogAction', () => {
  it('TAB-CLOSE-FORM-NO-MARK-1: writes a pending save mark while saving an entry and clears it after', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const h = createHarness();
    h.deps.adapterRef.current!.saveCareLog = vi.fn(() => gate);

    const saving = addCareLogAction(h.deps, h.draft);
    await vi.waitFor(() => expect(h.deps.adapterRef.current!.saveCareLog).toHaveBeenCalled());

    const raw = localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    release();
    await expect(saving).resolves.toBe(true);
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('persists the entry, cascades weight and legs onto the animal, and reports success', async () => {
    const h = createHarness({ weightGrams: 2450, showLegEarned: true });

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(true);

    expect(h.savedLogs).toHaveLength(1);
    expect(h.savedLogs[0]).toMatchObject({ animalId: 'animal-1', weightGrams: 2450, _rev: 1 });
    expect(h.savedAnimals).toHaveLength(1);
    expect(h.savedAnimals[0]).toMatchObject({ weightGrams: 2450, legsCount: 1, _rev: 2 });
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.notify).toHaveBeenCalledWith('Weight Check logged.');
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('stores a logged leg without adding it to Animal.legsCount, and the summary counts it once beside a show leg', async () => {
    const h = createHarness({ weightGrams: 0, showLegEarned: true });

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(true);

    expect(h.savedLogs).toHaveLength(1);
    expect(h.savedLogs[0]).toMatchObject({ animalId: 'animal-1', showLegEarned: true });
    expect(h.savedAnimals).toHaveLength(0);
    const storedAnimal = h.savedAnimals[0] ?? h.animal;
    expect(storedAnimal.legsCount).toBe(1);
    const show: ShowEvent = {
      id: 'show-1',
      species: 'Rabbit',
      name: 'Spring Show',
      location: '',
      sanctioningBody: 'ARBA',
      eventDateIso: '2026-11-29',
      entryDeadlineIso: '',
      enteredAnimalIds: ['animal-1'],
      results: [
        {
          animalId: 'animal-1',
          classPlacement: '',
          awards: [],
          judgeName: 'M. Rivera',
          judgeNotes: '',
          legsEarned: 1,
          legCertificateNumber: '',
          eLegAttachments: [],
        },
      ],
      notes: '',
      createdAt: '',
      updatedAt: '',
    };
    const summary = computeAnimalShowSummary(storedAnimal, [show], h.savedLogs);
    expect(summary.totalShowEventLegs).toBe(1);
    expect(summary.totalCareLogLegs).toBe(1);
    expect(summary.effectiveLegs).toBe(1);
  });

  it('does not touch the animal when the entry carries no weight and no show leg', async () => {
    const h = createHarness({ weightGrams: 0, showLegEarned: false });

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(true);

    expect(h.savedLogs).toHaveLength(1);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
  });

  it('survives a rejected write without throwing and reports it', async () => {
    const h = createHarness({ failSave: true });

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(false);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      expect.stringContaining('entry'),
      expect.any(Error)
    );
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('returns false without writing when the snapshot is unavailable', async () => {
    const h = createHarness();
    const deps: CareLogActionDeps = { ...h.deps, snapshotRef: { current: null }, snapshot: null };

    await expect(addCareLogAction(deps, h.draft)).resolves.toBe(false);

    expect(h.savedLogs).toHaveLength(0);
  });

  it('refuses a care log when its animal is gone from the fresh snapshot', async () => {
    const h = createHarness({ weightGrams: 1200 });
    h.deps.snapshotRef.current = makeEmptySnapshot();

    await expect(addCareLogAction(h.deps, h.draft)).resolves.toBe(false);

    expect(h.savedLogs).toHaveLength(0);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.recordOutboxOps).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('commitBenchEntryAction', () => {
  it('TAB-CLOSE-FORM-NO-MARK-1: writes a pending save mark while saving a Bench batch and clears it after', async () => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => store.clear(),
    });
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const h = createHarness();
    h.deps.adapterRef.current!.saveCareLog = vi.fn(() => gate);

    const saving = commitBenchEntryAction(h.deps, {
      animalId: h.animal.id,
      weightGrams: 2500,
    });
    await vi.waitFor(() => expect(h.deps.adapterRef.current!.saveCareLog).toHaveBeenCalled());

    const raw = localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    release();
    await expect(saving).resolves.toMatchObject({ ok: true });
    expect(localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('reports a refused bench write against the animal it was saving', async () => {
    const h = createHarness({ failSave: true });

    const result = await commitBenchEntryAction(h.deps, {
      animalId: h.animal.id,
      weightGrams: 2500,
    });

    expect(result.ok).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      `save Clipboard entry for ${h.animal.name}`,
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

describe('PRE-BIRTH-DATE-CARE-1 — care log and Bench dates', () => {
  it('addCareLogAction refuses a date before the animal birth and keeps the save untouched', async () => {
    const h = createHarness({ birthDateIso: '2026-06-01', weightGrams: 1200 });

    const ok = await addCareLogAction(h.deps, { ...h.draft, dateIso: '2026-05-01' });

    expect(ok).toBe(false);
    expect(h.savedLogs).toHaveLength(0);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('addCareLogAction refuses a date after today', async () => {
    const h = createHarness({ birthDateIso: '2026-06-01', weightGrams: 1200 });

    const ok = await addCareLogAction(h.deps, { ...h.draft, dateIso: '2099-01-01' });

    expect(ok).toBe(false);
    expect(h.savedLogs).toHaveLength(0);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('commitBenchEntryAction refuses a date before the animal birth with a plain reason', async () => {
    const h = createHarness({ birthDateIso: '2026-06-01' });

    const result = await commitBenchEntryAction(h.deps, {
      animalId: h.animal.id,
      dateIso: '2026-05-01',
      weightGrams: 1200,
    });

    expect(result).toEqual({
      ok: false,
      animalId: h.animal.id,
      summary: [],
      reason: "That date is before this animal's birth date of 2026-06-01. Pick a later date.",
    });
    expect(h.savedLogs).toHaveLength(0);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('commitBenchEntryAction refuses a date after today with a plain reason', async () => {
    const h = createHarness({ birthDateIso: '2026-06-01' });

    const result = await commitBenchEntryAction(h.deps, {
      animalId: h.animal.id,
      dateIso: '2099-01-01',
      weightGrams: 1200,
    });

    expect(result).toEqual({
      ok: false,
      animalId: h.animal.id,
      summary: [],
      reason: 'That date is after today. Pick today or earlier.',
    });
    expect(h.savedLogs).toHaveLength(0);
    expect(h.savedAnimals).toHaveLength(0);
    expect(h.notify).not.toHaveBeenCalled();
  });
});

describe('deleteCareLogAction', () => {
  it('deletes the row and records the delete operation', async () => {
    const h = createHarness();

    await deleteCareLogAction(h.deps, 'log-9');

    expect(h.deleted).toEqual(['log-9']);
    expect(h.recordOutboxOps).toHaveBeenCalledTimes(1);
    expect(h.reloadFromAdapter).toHaveBeenCalledTimes(1);
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('reports a refused delete instead of silently leaving the row', async () => {
    const h = createHarness({ failDelete: true });

    await expect(deleteCareLogAction(h.deps, 'log-9')).resolves.toBeUndefined();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete care log entry',
      expect.any(Error)
    );
    expect(h.recordOutboxOps).not.toHaveBeenCalled();
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });
});

function makeWeighIn(id: string, dateIso: string, weightGrams: number, animalId = 'animal-1'): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId,
    dateIso,
    type: 'Weight Check',
    title: 'Weight Check',
    weightGrams,
    showLegEarned: false,
    notes: '',
    _rev: 1,
    createdAt: '2026-01-15T12:00:00.000Z',
    updatedAt: '2026-01-15T12:00:00.000Z',
  };
}

describe('WALK-GROWTH-1 — the animal Weight follows the weight list', () => {
  it('moves the animal Weight to the corrected value when the latest weigh-in is edited', async () => {
    const logA = makeWeighIn('log-a', '2026-11-01', 3629);
    const logB = makeWeighIn('log-b', '2026-12-01', 4536);
    const h = createHarness({
      initialLogs: [logA, logB],
      initialAnimalWeightGrams: 4536,
    });

    const ok = await updateCareLogAction(h.deps, { ...logB, weightGrams: 4649 });

    expect(ok).toBe(true);
    expect(h.savedAnimals.at(-1)).toMatchObject({ weightGrams: 4649, _rev: 2 });
  });

  it('restores the animal Weight to the latest remaining weigh-in when a weigh-in is deleted', async () => {
    const logA = makeWeighIn('log-a', '2026-11-01', 3629);
    const logB = makeWeighIn('log-b', '2026-12-01', 4536);
    const h = createHarness({
      initialLogs: [logA, logB],
      initialAnimalWeightGrams: 4536,
    });

    await deleteCareLogAction(h.deps, 'log-b');

    expect(h.deleted).toEqual(['log-b']);
    expect(h.savedAnimals.at(-1)).toMatchObject({ weightGrams: 3629, _rev: 2 });
  });

  it('clears the animal Weight to unweighed when the only weigh-in is deleted', async () => {
    const logA = makeWeighIn('log-a', '2026-11-01', 3629);
    const h = createHarness({
      initialLogs: [logA],
      initialAnimalWeightGrams: 3629,
    });

    await deleteCareLogAction(h.deps, 'log-a');

    expect(h.savedAnimals.at(-1)).toMatchObject({ weightGrams: 0, _rev: 2 });
  });

  it('keeps the animal Weight on the newer weigh-in when an older weigh-in is logged later', async () => {
    const logB = makeWeighIn('log-b', '2026-12-01', 4536);
    const h = createHarness({
      initialLogs: [logB],
      initialAnimalWeightGrams: 4536,
    });

    const ok = await addCareLogAction(h.deps, {
      ...h.draft,
      dateIso: '2026-11-01',
      weightGrams: 3629,
    });

    expect(ok).toBe(true);
    expect(h.savedAnimals.at(-1)).toMatchObject({ weightGrams: 4536 });
  });
});
