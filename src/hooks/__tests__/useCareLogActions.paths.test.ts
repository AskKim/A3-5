// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Animal, CareLog } from '../../domain/models';
import { STALE_RECORD_SAVE_NOTICE } from '../../domain/syncOutbox';
import { makeAnimal, makeEmptySnapshot } from '../../domain/__tests__/testFixtures';
import {
  commitBenchEntryAction,
  updateCareLogAction,
  useCareLogActions,
  type CareLogActionDeps,
  type CareLogAdapterPort,
} from '../workspaceStore/useCareLogActions';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function makeLog(id: string, overrides: Partial<CareLog> = {}): CareLog {
  return {
    id,
    species: 'Rabbit',
    animalId: 'animal-1',
    dateIso: '2026-11-29',
    type: 'Weight Check',
    title: 'Weekly weigh-in',
    weightGrams: 2400,
    showLegEarned: false,
    notes: '',
    _rev: 1,
    createdAt: '2026-11-29T00:00:00.000Z',
    updatedAt: '2026-11-29T00:00:00.000Z',
    ...overrides,
  };
}

function createHarness(options: { animal?: Animal; logs?: CareLog[]; failUpdate?: boolean } = {}) {
  const animal =
    options.animal ??
    makeAnimal('animal-1', { weightGrams: 2000, birthDateIso: '2026-01-01', _rev: 1 });
  const snapshot = makeEmptySnapshot({ animals: [animal], careLogs: options.logs ?? [] });
  const logged: CareLog[] = [];
  const loggedBatches: CareLog[][] = [];
  const savedAnimals: Animal[] = [];
  const deleted: string[] = [];
  const adapter: CareLogAdapterPort = {
    saveCareLog: async (log) => {
      if (options.failUpdate) throw new Error('write failed');
      logged.push(log);
    },
    saveCareLogsBatch: async (logs) => {
      loggedBatches.push(logs);
    },
    saveAnimal: async (next) => {
      savedAnimals.push(next);
    },
    deleteCareLog: async (id) => {
      deleted.push(id);
    },
  };
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const reloadFromAdapter = vi.fn(async () => {});
  const deps: CareLogActionDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    snapshot,
    adapterRef: { current: adapter },
    deviceId: 'device-test',
    nextEntityRev: (_uuid, currentRev) => (currentRev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
  };
  return {
    deps,
    adapter,
    snapshot,
    animal,
    logged,
    loggedBatches,
    savedAnimals,
    deleted,
    notify,
    reportPersistenceFailure,
    reloadFromAdapter,
    setSnapshot: (next: typeof snapshot | null) => {
      deps.snapshotRef.current = next;
    },
  };
}

describe('useCareLogActions paths', () => {
  it('refuses a stale or missing update and a pre-birth update date', async () => {
    const log = makeLog('log-1');
    const h = createHarness({ logs: [log] });

    expect(await updateCareLogAction(h.deps, { ...log, title: 'new' }, 2)).toBe(false);
    expect(h.notify).toHaveBeenCalledWith(STALE_RECORD_SAVE_NOTICE);

    h.notify.mockClear();
    expect(await updateCareLogAction(h.deps, { ...log, id: 'missing' })).toBe(false);
    expect(h.notify).not.toHaveBeenCalled();

    expect(
      await updateCareLogAction(h.deps, { ...log, dateIso: '2025-12-01', title: 'old' })
    ).toBe(false);
    expect(h.logged).toHaveLength(0);
  });

  it('uses the atomic care-log-with-animal adapter when updating a weigh-in', async () => {
    const log = makeLog('log-1');
    const h = createHarness({ logs: [log] });
    const saveCareLogWithAnimal = vi.fn(async () => {});
    h.adapter.saveCareLogWithAnimal = saveCareLogWithAnimal;

    const ok = await updateCareLogAction(h.deps, { ...log, weightGrams: 2500 });

    expect(ok).toBe(true);
    expect(saveCareLogWithAnimal).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'log-1', weightGrams: 2500 }),
      expect.objectContaining({ id: h.animal.id, weightGrams: 2500 }),
      expect.anything()
    );
  });

  it('commits a Bench entry through the atomic save path and updates the animal', async () => {
    const h = createHarness();
    const saveCareLogWithAnimal = vi.fn(async () => {});
    h.adapter.saveCareLogWithAnimal = saveCareLogWithAnimal;

    const result = await commitBenchEntryAction(h.deps, {
      animalId: h.animal.id,
      dateIso: '2026-11-29',
      weightGrams: 2500,
    });

    expect(result.ok).toBe(true);
    expect(h.loggedBatches.length + h.logged.length).toBeGreaterThan(0);
    expect(h.savedAnimals.at(-1)).toMatchObject({ id: h.animal.id, weightGrams: 2500 });
    expect(h.reloadFromAdapter).toHaveBeenCalled();
  });

  it('reports a failed update and returns a false result with the right shape', async () => {
    const log = makeLog('log-1');
    const h = createHarness({ logs: [log], failUpdate: true });

    expect(await updateCareLogAction(h.deps, { ...log, weightGrams: 2500 })).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'save Weight Check entry',
      expect.any(Error)
    );
  });

  it('returns safe failure results from Bench commits for missing state or no-change drafts', async () => {
    const h = createHarness();
    h.setSnapshot(null);
    h.deps.snapshot = null;
    expect(
      await commitBenchEntryAction(h.deps, { animalId: 'animal-1', weightGrams: 2500 })
    ).toEqual({ ok: false, animalId: 'animal-1', summary: [] });

    const h2 = createHarness();
    expect(
      await commitBenchEntryAction(h2.deps, { animalId: 'missing', weightGrams: 2500 })
    ).toEqual({ ok: false, animalId: 'missing', summary: [] });

    const h3 = createHarness({
      animal: makeAnimal('animal-1', { offloadedColdKey: 'cold-1' }),
    });
    expect(
      await commitBenchEntryAction(h3.deps, { animalId: 'animal-1', weightGrams: 2500 })
    ).toEqual({ ok: false, animalId: 'animal-1', summary: [] });

    const h4 = createHarness();
    expect(
      await commitBenchEntryAction(h4.deps, {
        animalId: h4.animal.id,
        dateIso: '2026-11-29',
      })
    ).toEqual({ ok: false, animalId: h4.animal.id, summary: [] });
  });

  it('wires all callbacks through the hook', async () => {
    const log = makeLog('log-1');
    const h = createHarness({ logs: [log] });
    const { result } = renderHook(() => useCareLogActions(h.deps));

    await result.current.updateCareLog({ ...log, weightGrams: 2500 });
    expect(h.savedAnimals.at(-1)).toMatchObject({ weightGrams: 2500 });

    const added = await result.current.addCareLog({
      species: 'Rabbit',
      animalId: h.animal.id,
      dateIso: '2026-11-29',
      type: 'Weight Check',
      title: 'Hook entry',
      weightGrams: 0,
      showLegEarned: false,
      notes: '',
    });
    expect(added).toBe(true);

    const bench = await result.current.commitBenchEntry(
      { animalId: h.animal.id, dateIso: '2026-11-29', weightGrams: 2600 },
      { suppressStatusMessage: true }
    );
    expect(bench.ok).toBe(true);

    await result.current.deleteCareLog('log-1');
    expect(h.deleted).toEqual(['log-1']);
  });
});
