// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord } from '../../domain/models';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import { PENDING_KEEPER_ACTION_STORAGE_KEY } from '../workspaceStore/pendingKeeperAction';
import { planKindlingImport } from '../../domain/importers/kindlingCsvImport';
import {
  countHerdFilterTabCounts,
  filterAndSortHerdAnimals,
} from '../../components/herd/herdSelectors';
import { isAnimalActive, normalizeAnimalStatus, promoteAgedKits } from '../../domain/models/helpers';
import { prepareHerdBossImport } from '../../domain/importers/herdBossRunState';
import { makeAnimal, makeEmptySnapshot, makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import {
  completeBreedingTaskWithOutcomeAction,
  deleteBreedingAction,
  logBreedingAction,
  recalculateBreedingPostBirthTasksAction,
  updateBreedingOutcomeAction,
  useBreeding,
} from '../workspaceStore/useBreeding';

const sire = { id: 's1', name: 'Buck', species: 'Rabbit', sex: 'Male', tattoo: 'B1' } as Animal;
const dam = { id: 'd1', name: 'Doe', species: 'Rabbit', sex: 'Female', tattoo: 'D1' } as Animal;

const breeding = (over: Partial<BreedingRecord> = {}): BreedingRecord =>
  ({
    id: 'b1',
    species: 'Rabbit',
    sireId: 's1',
    damId: 'd1',
    sireName: 'Buck',
    damName: 'Doe',
    bredDateIso: '2026-01-01',
    expectedDueDateIso: '2026-01-31',
    actualBirthDateIso: '',
    status: 'Bred',
    notes: '',
    liveCount: 0,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    offspringCreated: false,
    _rev: 1,
    ...over,
  }) as BreedingRecord;

const task = (over: Partial<WorkspaceTask> = {}): WorkspaceTask =>
  ({
    id: 't1',
    title: 'Palpate Doe',
    completed: false,
    dueDateIso: '2026-01-15',
    linkedBreedingId: 'b1',
    linkedAnimalIds: [],
    _rev: 1,
    ...over,
  }) as WorkspaceTask;

const snapshotOf = (over: Partial<WorkspaceSnapshot> = {}) =>
  ({
    animals: [sire, dam],
    breedings: [breeding()],
    tasks: [],
    speciesProfiles: [],
    settings: { workspaceName: 'Workspace', breederName: 'Kim' },
    ...over,
  }) as unknown as WorkspaceSnapshot;

function makeDeps(over: Partial<WorkspaceSnapshot> = {}) {
  const snapshot = snapshotOf(over);
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) => fn()) as unknown as <
      T,
    >(
      fn: () => Promise<T>
    ) => Promise<T>,
    adapter: {
      saveAnimalsBatch: vi.fn(async () => undefined),
      saveBreedingsBatch: vi.fn(async () => undefined),
      saveBreeding: vi.fn(async () => undefined),
      saveTasksBatch: vi.fn(async () => undefined),
      saveTask: vi.fn(async () => undefined),
      deleteTasksBatch: vi.fn(async () => undefined),
      deleteBreeding: vi.fn(async () => undefined),
    },
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-01-20T10:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    isOnline: vi.fn(() => false),
    setPendingCalendarSync: vi.fn(),
  };
  return deps;
}

describe('logBreedingAction', () => {
  it('saves the pairing and cascades chores when asked', async () => {
    const deps = makeDeps();

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.expectedDueDateIso > '2026-02-01').toBe(true);
    expect(deps.adapter.saveTasksBatch).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('tasks'));
  });

  it('refuses when neither a sire nor a sire name is supplied', async () => {
    const deps = makeDeps();
    const ok = await logBreedingAction(deps, {
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });
    expect(ok).toBe(false);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
  });

  it('reports a failed pairing instead of toasting success', async () => {
    const deps = makeDeps();
    (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('disk full')
    );

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'save breeding record',
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('TAB-CLOSE-FORM-NO-MARK-1: writes a pending save mark while logging a pairing and clears it after', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const deps = makeDeps();
    deps.adapter.saveBreeding = vi.fn(() => gate);
    window.localStorage.clear();

    const saving = logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });
    await vi.waitFor(() => expect(deps.adapter.saveBreeding).toHaveBeenCalled());

    const raw = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    release();
    await expect(saving).resolves.toBe(true);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('TAB-CLOSE-FORM-NO-MARK-1: writes a pending save mark while editing a pairing and clears it after', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const deps = makeDeps();
    deps.adapter.saveBreeding = vi.fn(() => gate);
    window.localStorage.clear();

    const saving = logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: 'Edited pairing',
      autoScheduleChores: false,
      editBreeding: breeding(),
      editBreedingBaseRev: 1,
    });
    await vi.waitFor(() => expect(deps.adapter.saveBreeding).toHaveBeenCalled());

    const raw = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    release();
    await expect(saving).resolves.toBe(true);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('quick-adds a missing dam when only her name is given', async () => {
    const deps = makeDeps();
    const ok = await logBreedingAction(deps, {
      sire,
      quickDamName: '  New Doe ',
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });
    expect(ok).toBe(true);
    const parents = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(parents[0].name).toBe('New Doe');
    expect(parents[0].sex).toBe('Female');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('New Doe'));
  });

  it('refuses to log a pairing when the store has no snapshot', async () => {
    const deps = makeDeps();
    deps.snapshotRef = { current: null };
    deps.snapshot = null as unknown as WorkspaceSnapshot;

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });

    expect(ok).toBe(false);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('quick-adds a missing parent and flags it for attention', async () => {
    const deps = makeDeps();
    const ok = await logBreedingAction(deps, {
      dam,
      quickSireName: '  New Buck  ',
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: false,
    });
    expect(ok).toBe(true);
    const parents = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(parents[0].name).toBe('New Buck');
    expect(parents[0].needsAttention).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('New Buck'));
  });

  it('refuses a pairing when a chosen sire or dam is gone from the fresh snapshot', async () => {
    for (const [label, presentAnimals] of [
      ['sire', [dam]],
      ['dam', [sire]],
    ] as const) {
      const deps = makeDeps({ animals: [...presentAnimals] });
      const ok = await logBreedingAction(deps, {
        sire,
        dam,
        bredDateIso: '2026-02-01',
        status: 'Bred',
        notes: '',
        autoScheduleChores: true,
      });
      expect(ok, label).toBe(false);
      expect(deps.adapter.saveBreeding, label).not.toHaveBeenCalled();
      expect(deps.adapter.saveAnimalsBatch, label).not.toHaveBeenCalled();
      expect(deps.adapter.saveTasksBatch, label).not.toHaveBeenCalled();
      expect(deps.recordOutboxOps, label).not.toHaveBeenCalled();
      expect(deps.reloadFromAdapter, label).not.toHaveBeenCalled();
      expect(deps.notify, label).not.toHaveBeenCalled();
    }
  });
});

describe('updateBreedingOutcomeAction', () => {
  it('TAB-CLOSE-FORM-NO-MARK-1: writes a pending save mark while saving an outcome and clears it after', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const deps = makeDeps();
    deps.adapter.saveBreeding = vi.fn(() => gate);
    window.localStorage.clear();

    const saving = updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 5,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    await vi.waitFor(() => expect(deps.adapter.saveBreeding).toHaveBeenCalled());

    const raw = window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY);
    expect(raw).toBeTruthy();
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 1, action: 'save' });
    expect(typeof JSON.parse(raw ?? '{}').tabId).toBe('string');

    release();
    await expect(saving).resolves.toBe(true);
    expect(window.localStorage.getItem(PENDING_KEEPER_ACTION_STORAGE_KEY)).toBeNull();
  });

  it('registers newborn kits as Kit and reports the created count', async () => {
    const deps = makeDeps();
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 5,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 2,
    });
    expect(ok).toBe(true);
    const juniors = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(juniors).toHaveLength(2);
    expect(juniors.every((j) => j.status === 'Kit')).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.offspringCreated).toBe(true);
    expect(saved._rev).toBe(2);
  });

  it('keeps a saved kit a Kit when the row is read back, so the Kits chip counts it', async () => {
    const deps = makeDeps();
    await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 5,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 3,
    });
    const created = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    // The store writes `Kit`; the row mapper decides what the app reads back, so read it the same way.
    const readBack: Animal[] = created.map((a) => ({ ...a, status: normalizeAnimalStatus(a.status) }));
    expect(readBack.map((a) => a.status)).toEqual(['Kit', 'Kit', 'Kit']);
    expect(countHerdFilterTabCounts(readBack, new Map(), 'Active').kitCount).toBe(3);
  });

  it('clears pending chores when the breeding is marked missed', async () => {
    const deps = makeDeps({
      tasks: [
        task({ id: 't1', title: 'Palpate Doe', category: 'Palpation' }),
        task({ id: 't2', title: 'Check nestbox', category: 'Nestbox' }),
      ],
    });
    await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Missed',
      actualBirthDateIso: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    expect(deps.adapter.deleteTasksBatch).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('cleared'));
  });

  it('closes the pairing expected-kindling chore when a litter is logged early or late and leaves other chores open', async () => {
    for (const [label, actualBirthDateIso] of [
      ['early', '2026-01-20'],
      ['late', '2026-02-04'],
    ] as const) {
      const kindling = task({
        id: 'kindling-1',
        title: 'Expected Kindling Check & Kit Count: Doe (× Buck)',
        category: 'Birth Check',
        dueDateIso: '2026-01-31',
        linkedBreedingId: 'b1',
      });
      const palpation = task({
        id: 'palp-1',
        title: 'Palpation Check: Doe (× Buck)',
        category: 'Palpation',
        dueDateIso: '2026-01-15',
        linkedBreedingId: 'b1',
      });
      const otherPairing = task({
        id: 'kindling-2',
        title: 'Expected Kindling Check & Kit Count: Willow (× Ash)',
        category: 'Birth Check',
        dueDateIso: '2026-02-10',
        linkedBreedingId: 'b2',
      });
      const deps = makeDeps({ tasks: [kindling, palpation, otherPairing] });

      const ok = await updateBreedingOutcomeAction(deps, breeding(), {
        status: 'Born',
        actualBirthDateIso,
        liveCount: 4,
        stillbornCount: 1,
        fosteredCount: 0,
        weanedCount: 0,
        notes: '',
        registerJuniorCount: 0,
      });

      expect(ok, label).toBe(true);
      const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
        .calls[0][0] as BreedingRecord;
      expect(saved.liveCount, label).toBe(4);
      expect(saved.stillbornCount, label).toBe(1);
      const savedBatches = (deps.adapter.saveTasksBatch as unknown as ReturnType<typeof vi.fn>).mock
        .calls.map((call) => call[0] as WorkspaceTask[]);
      const savedIds = savedBatches.flat().map((t) => t.id);
      const closed = savedBatches.flat().filter((t) => t.id === 'kindling-1');
      expect(closed, label).toHaveLength(1);
      expect(closed[0].completed, label).toBe(true);
      expect(closed[0]._rev, label).toBe(2);
      expect(savedIds, label).not.toContain('palp-1');
      expect(savedIds, label).not.toContain('kindling-2');
      expect(deps.adapter.deleteTasksBatch).not.toHaveBeenCalled();
    }
  });

  it('reports failure instead of claiming the litter was saved', async () => {
    const deps = makeDeps();
    (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('quota')
    );
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 1,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    expect(ok).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith('save litter outcome', expect.any(Error));
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('updates the existing litter kits on a save again instead of creating a second set', async () => {
    const existingKits = [1, 2, 3, 4].map(
      (n) =>
        ({
          id: `kit-${n}`,
          name: `Doe Kit #${n}`,
          tattoo: `D1-K${n}`,
          species: 'Rabbit',
          sex: n % 2 === 0 ? 'Male' : 'Female',
          status: 'Kit',
          birthDateIso: '2026-01-30',
          sireId: 's1',
          damId: 'd1',
          notes: 'Auto-registered from Buck × Doe litter.',
          createdAt: '2026-01-30T00:00:00.000Z',
          updatedAt: '2026-01-30T00:00:00.000Z',
        }) as Animal
    );
    const kindled = breeding({
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      offspringCreated: true,
    });
    const deps = makeDeps({
      animals: [sire, dam, ...existingKits],
      breedings: [kindled],
    });
    const ok = await updateBreedingOutcomeAction(deps, kindled, {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 4,
      offspringDrafts: [
        { name: 'Doe Kit #1', tattoo: 'D1-K1', sex: 'Female' },
        { name: 'Doe Kit #2', tattoo: 'D1-K2', sex: 'Male' },
        { name: 'Doe Kit #3', tattoo: 'D1-K3', sex: 'Female' },
        { name: 'Ash', tattoo: 'D1-K4', sex: 'Male' },
      ],
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls.flatMap((call) => call[0]) as Animal[];
    expect(saved).toHaveLength(4);
    expect(saved.map((a) => a.id).sort()).toEqual(existingKits.map((k) => k.id).sort());
    expect(saved.find((a) => a.id === 'kit-4')?.name).toBe('Ash');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('updated'));
    expect(deps.notify).not.toHaveBeenCalledWith(expect.stringContaining('created'));
  });
});

describe('an outcome that shifts the post-birth chores', () => {
  it('moves the weaning chore to the real birth date and says how many moved', async () => {
    const deps = makeDeps({
      breedings: [breeding({ actualBirthDateIso: '', status: 'Bred' })],
      tasks: [
        task({
          id: 't1',
          category: 'Weaning',
          title: 'Wean kits: first litter',
          dueDateIso: '2026-03-01',
        }),
      ],
    });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
      shiftPostBirthTasksToActualDate: true,
    });

    expect(ok).toBe(true);
    expect(deps.adapter.saveTasksBatch).toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('shifted 1 post-birth task'));
  });

  it('keeps a litter kit and the dam Active after a kindling', async () => {
    // The app creates a dam the herd never defined (a HerdBoss row naming an unknown dam). No
    // keeper chose a status, so she must start Active, not Retired or archived.
    const state = prepareHerdBossImport([], makeEmptySnapshot(), {
      fallbackSpeciesName: 'Rabbit',
    });
    const autoDamId = state.resolveOrCreateAncestor(
      'Rabbit',
      'Doe A',
      'Female',
      'New Zealand',
      ''
    );
    const autoDam = state.animalsById.get(autoDamId)!;
    expect(autoDam.status).toBe('Active');
    expect(autoDam.archived).toBe(false);

    // The keeper logs the kindling with "add kits to the herd" ticked.
    const sireAnimal = makeAnimal('s1', {
      name: 'Buck',
      species: 'Rabbit',
      sex: 'Male',
      tattoo: 'BUCK',
      status: 'Active',
    });
    const litter = breeding({
      sireId: sireAnimal.id,
      sireName: sireAnimal.name,
      damId: autoDam.id,
      damName: autoDam.name,
    });
    const deps = makeDeps({
      animals: [sireAnimal, autoDam],
      breedings: [litter],
    });
    const ok = await updateBreedingOutcomeAction(deps, litter, {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 2,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 2,
    });
    expect(ok).toBe(true);
    const kits = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(2);
    for (const kit of kits) {
      // The Kit convention is an active herd status; never Retired or archived by default.
      expect(kit.status).toBe('Kit');
      expect(isAnimalActive(kit)).toBe(true);
      expect(kit.archived).toBe(false);
    }
    // The dam stays Active after the kindling save and after the stored status is read back.
    expect(autoDam.status).toBe('Active');
    expect(isAnimalActive(autoDam)).toBe(true);
    expect(normalizeAnimalStatus(autoDam.status)).toBe('Active');
  });

  it('creates one animal per live kit, none for a stillborn, in the dam hutch with unique names', async () => {
    // What a breeder does: tick "Add these kits to the herd", type 5 born with 2 stillborn, save.
    const damWithHutch = { ...dam, cageLocation: 'Hutch R-07' } as Animal;
    const deps = makeDeps({ animals: [sire, damWithHutch] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 5,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      // A stale register field asks for 5; the live count is the ceiling.
      registerJuniorCount: 5,
    });

    expect(ok).toBe(true);
    const kits = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(3);
    expect(kits.every((k) => k.status === 'Kit')).toBe(true);
    expect(kits.map((k) => k.birthDateIso)).toEqual(['2026-01-30', '2026-01-30', '2026-01-30']);
    expect(kits.every((k) => k.damId === 'd1' && k.sireId === 's1')).toBe(true);
    expect(kits.every((k) => k.cageLocation === 'Hutch R-07')).toBe(true);
    expect(new Set(kits.map((k) => k.name)).size).toBe(3);
    expect(new Set(kits.map((k) => k.tattoo)).size).toBe(3);

    // The herd a breeder opens: the Kits chip counts the three new records.
    const counts = countHerdFilterTabCounts(kits, new Map(), 'Active');
    expect(counts.kitCount).toBe(3);
    expect(
      filterAndSortHerdAnimals({
        animals: kits,
        query: '',
        statusFilter: 'Active',
        filterKey: 'Kit',
        sortBy: 'default',
        hasCarrierFilter: false,
        carrierFilterMode: 'all',
        carrierTraitQuery: '',
        fullCarrierAnalysisById: new Map(),
        conflictsByAnimalId: new Map(),
        withdrawalByAnimalId: new Map(),
      })
    ).toHaveLength(3);

    // A second litter from the same dam must not reuse "Doe Kit #1" or "D1-K1".
    const secondDeps = makeDeps({ animals: [sire, damWithHutch, ...kits] });
    await updateBreedingOutcomeAction(secondDeps, breeding({ id: 'b2' }), {
      status: 'Born',
      actualBirthDateIso: '2026-06-30',
      liveCount: 3,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 3,
    });
    const secondLitter = (secondDeps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as Animal[];
    const firstNames = new Set(kits.map((k) => k.name));
    expect(secondLitter.every((k) => !firstNames.has(k.name))).toBe(true);
    const firstTattoos = new Set(kits.map((k) => k.tattoo));
    expect(secondLitter.every((k) => !firstTattoos.has(k.tattoo))).toBe(true);
  });

  it('lets a saved litter be promoted to Junior on the next boot, and the Kits chip follows', async () => {
    // Save a litter born in May, then run the boot pass the app runs on every load, six months on.
    const damWithHutch = { ...dam, cageLocation: 'Hutch R-07' } as Animal;
    const deps = makeDeps({ animals: [sire, damWithHutch] });
    await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-05-01',
      liveCount: 3,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 2,
    });
    const kits = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(countHerdFilterTabCounts(kits, new Map(), 'Active').kitCount).toBe(2);

    const promoted = promoteAgedKits(kits, [{ name: 'Rabbit', juniorAgeMonths: 6 } as never], '2026-12-12');
    expect(promoted.promoted).toHaveLength(2);
    const herd = promoted.animals;
    const counts = countHerdFilterTabCounts(herd, new Map(), 'Active');
    expect(counts.kitCount).toBe(0);
    expect(counts.juniorCount).toBe(2);
    expect(herd.every((a) => a.status === 'Junior' && a.notes.includes('Became Junior automatically'))).toBe(true);
  });

  it('registers juniors from named drafts instead of a bare count', async () => {
    const deps = makeDeps();

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 2,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 2,
      offspringDrafts: [
        { name: 'Ash', tattoo: 'J1', sex: 'Male' },
        { name: 'Birch', tattoo: 'J2', sex: 'Female' },
      ],
    });

    expect(ok).toBe(true);
    const juniors = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(juniors.map((j) => j.name)).toEqual(['Ash', 'Birch']);
    expect(juniors.map((j) => j.tattoo)).toEqual(['J1', 'J2']);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('2'));
  });
});

describe('recalculateBreedingPostBirthTasksAction', () => {
  it('refuses to run before a birth date is recorded', async () => {
    const deps = makeDeps({ breedings: [breeding()] });
    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');
    expect(ok).toBe(false);
    expect(deps.notify).toHaveBeenCalledWith(
      'Record an actual birth date before recalculating post-birth tasks.'
    );
    expect(deps.adapter.saveTasksBatch).not.toHaveBeenCalled();
  });

  it('reports a failed chore shift instead of claiming the chores moved', async () => {
    const deps = makeDeps({
      breedings: [breeding({ actualBirthDateIso: '2026-01-30', status: 'Born' })],
      tasks: [
        task({
          id: 't1',
          category: 'Weaning',
          title: 'Wean kits: first litter',
          dueDateIso: '2026-12-01',
        }),
      ],
    });
    (deps.adapter.saveTasksBatch as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('quota')
    );

    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');

    expect(ok).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'recalculate post-birth tasks',
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('says so when chores already match the birth date', async () => {
    const deps = makeDeps({ breedings: [breeding({ actualBirthDateIso: '2026-01-30' })], tasks: [] });
    const ok = await recalculateBreedingPostBirthTasksAction(deps, 'b1');
    expect(ok).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith('Post-birth tasks already match the actual birth date.');
  });
});

describe('completeBreedingTaskWithOutcomeAction', () => {
  it('completes an unlinked chore without touching a breeding', async () => {
    const deps = makeDeps();
    const ok = await completeBreedingTaskWithOutcomeAction(
      deps,
      task({ linkedBreedingId: undefined }),
      { kind: 'palpated_positive' }
    );
    expect(ok).toBe(true);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Task marked complete.');
  });

  it('reports a failed checkoff instead of marking the chore complete', async () => {
    const deps = makeDeps();
    (deps.adapter.saveTask as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('locked')
    );

    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'palpated_positive',
    });

    expect(ok).toBe(false);
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'complete breeding outcome task',
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('promotes a positive palpation to Palpated Positive', async () => {
    const deps = makeDeps();
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'palpated_positive',
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.status).toBe('Palpated Positive');
    expect(saved._rev).toBe(2);
  });

  it('undos a quick checkoff on the current task and reverts only the linked outcome', async () => {
    const currentTask = task({
      id: 't1',
      title: 'Edited after tick',
      completed: true,
      linkedBreedingId: 'b1',
    });
    const deps = makeDeps({
      breedings: [
        breeding({
          status: 'Born',
          actualBirthDateIso: '2026-01-30',
          liveCount: 4,
          stillbornCount: 0,
          fosteredCount: 0,
        }),
      ],
      tasks: [currentTask],
    });

    const ok = await completeBreedingTaskWithOutcomeAction(deps, currentTask, {
      kind: 'undo_recorded',
      previous: {
        status: 'Bred',
        palpationResult: '',
        palpationDateIso: '',
        actualBirthDateIso: '',
        liveCount: 0,
        stillbornCount: 0,
        weanedCount: 0,
        weanedDateIso: '',
      },
      suppressStatusMessage: true,
    });

    expect(ok).toBe(true);
    const savedTask = (deps.adapter.saveTask as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceTask;
    expect(savedTask).toMatchObject({
      id: 't1',
      title: 'Edited after tick',
      completed: false,
      _rev: 2,
    });
    const savedBreeding = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(savedBreeding).toMatchObject({
      status: 'Bred',
      actualBirthDateIso: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
    });
    expect(deps.notify).not.toHaveBeenCalled();
  });

  it('does nothing when undo targets a deleted task', async () => {
    const deps = makeDeps({ tasks: [], breedings: [breeding()] });
    const ok = await completeBreedingTaskWithOutcomeAction(
      deps,
      task({ id: 'deleted-task', completed: true, linkedBreedingId: 'b1' }),
      {
        kind: 'undo_recorded',
        previous: {
          status: 'Bred',
          palpationResult: '',
          palpationDateIso: '',
          actualBirthDateIso: '',
          liveCount: 0,
          stillbornCount: 0,
          weanedCount: 0,
          weanedDateIso: '',
        },
      }
    );

    expect(ok).toBe(true);
    expect(deps.adapter.saveTask).not.toHaveBeenCalled();
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
  });

  it('defaults a palpation date to the keeper local day near a UTC day boundary', async () => {
    const prevTz = process.env.TZ;
    process.env.TZ = 'America/Chicago';
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-12-27T02:00:00.000Z'));
      const deps = makeDeps();
      (deps.nowIsoUtc as unknown as ReturnType<typeof vi.fn>).mockImplementation(() =>
        new Date().toISOString()
      );
      const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
        kind: 'palpated_positive',
      });
      expect(ok).toBe(true);
      const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
        .calls[0][0] as BreedingRecord;
      expect(saved.palpationDateIso).toBe('2026-12-26');
    } finally {
      vi.useRealTimers();
      if (prevTz === undefined) delete process.env.TZ;
      else process.env.TZ = prevTz;
    }
  });

  it('saves a palpation result with its date and promotes Probably pregnant', async () => {
    const deps = makeDeps();
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'palpation_recorded',
      result: 'Probably pregnant',
      dateIso: '2026-12-15',
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.palpationResult).toBe('Probably pregnant');
    expect(saved.palpationDateIso).toBe('2026-12-15');
    expect(saved.status).toBe('Palpated Positive');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Probably pregnant'));
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('2026-12-15'));
  });

  it('saves Probably not without marking the pairing Missed', async () => {
    const deps = makeDeps();
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'palpation_recorded',
      result: 'Probably not',
      dateIso: '2026-12-15',
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.palpationResult).toBe('Probably not');
    expect(saved.palpationDateIso).toBe('2026-12-15');
    expect(saved.status).toBe('Bred');
    expect(deps.adapter.deleteTasksBatch).not.toHaveBeenCalled();
  });

  it('names the old and new value when a palpation result is changed', async () => {
    const deps = makeDeps({
      breedings: [
        breeding({
          status: 'Palpated Positive',
          palpationResult: 'Probably pregnant',
          palpationDateIso: '2026-12-10',
        }),
      ],
    });
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'palpation_recorded',
      result: 'Unsure',
      dateIso: '2026-12-15',
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.palpationResult).toBe('Unsure');
    expect(saved.palpationDateIso).toBe('2026-12-15');
    expect(saved.status).toBe('Bred');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('Unsure'));
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('was Probably pregnant'));
  });

  it('records a birth, keeps the completed chore out of the shift set and reports counts', async () => {
    const deps = makeDeps({ tasks: [task()] });
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'birth_recorded',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      stillbornCount: 0,
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.status).toBe('Born');
    expect(saved.actualBirthDateIso).toBe('2026-01-30');
    expect(saved.liveCount).toBe(4);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('4 live / 0 stillborn for Doe'));
  });

  it('closes the pairing expected-kindling chore when a birth is logged from a chore and leaves other chores open', async () => {
    const birthTask = task({ id: 't-birth', category: 'Birth Check', title: 'Check the litter' });
    const kindling = task({
      id: 'kindling-1',
      title: 'Expected Kindling Check & Kit Count: Doe (× Buck)',
      category: 'Birth Check',
      dueDateIso: '2026-01-31',
      linkedBreedingId: 'b1',
    });
    const nestbox = task({
      id: 'nest-1',
      title: 'Place Nestbox: Doe (× Buck)',
      category: 'Nestbox',
      dueDateIso: '2026-01-28',
      linkedBreedingId: 'b1',
    });
    const otherPairing = task({
      id: 'kindling-2',
      title: 'Expected Kindling Check & Kit Count: Willow (× Ash)',
      category: 'Birth Check',
      dueDateIso: '2026-02-10',
      linkedBreedingId: 'b2',
    });
    const deps = makeDeps({ tasks: [birthTask, kindling, nestbox, otherPairing] });

    const ok = await completeBreedingTaskWithOutcomeAction(deps, birthTask, {
      kind: 'birth_recorded',
      actualBirthDateIso: '2026-02-04',
      liveCount: 4,
      stillbornCount: 1,
      shiftPostBirthTasks: false,
    });

    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.liveCount).toBe(4);
    expect(saved.stillbornCount).toBe(1);
    const savedBatches = (deps.adapter.saveTasksBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls.map((call) => call[0] as WorkspaceTask[]);
    const savedIds = savedBatches.flat().map((t) => t.id);
    const closed = savedBatches.flat().filter((t) => t.id === 'kindling-1');
    expect(closed).toHaveLength(1);
    expect(closed[0].completed).toBe(true);
    expect(closed[0]._rev).toBe(2);
    expect(savedIds).not.toContain('t-birth');
    expect(savedIds).not.toContain('nest-1');
    expect(savedIds).not.toContain('kindling-2');
    expect(deps.adapter.deleteTasksBatch).not.toHaveBeenCalled();
  });
});

describe('deleteBreedingAction', () => {
  it('deletes the record and every chore linked to it', async () => {
    const deps = makeDeps({ tasks: [task({ id: 't1' }), task({ id: 't2' }), task({ id: 't9', linkedBreedingId: undefined })] });
    await deleteBreedingAction(deps, 'b1');
    expect(deps.adapter.deleteBreeding).toHaveBeenCalledWith('b1');
    const ops = (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as Array<{
      entity_type: string;
      entity_uuid: string;
      field_name: string;
    }>;
    const deleted = ops.filter((o) => o.field_name === '__delete__').map((o) => o.entity_uuid);
    expect(deleted.sort()).toEqual(['b1', 't1', 't2']);
    expect(deps.notify).toHaveBeenCalledWith('Breeding & linked tasks removed.');
  });

  it('reports a failure instead of toasting success', async () => {
    const deps = makeDeps();
    (deps.adapter.deleteBreeding as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(
      new Error('locked')
    );
    await deleteBreedingAction(deps, 'b1');
    expect(deps.reportPersistenceFailure).toHaveBeenCalledWith(
      'delete breeding record',
      expect.any(Error)
    );
    expect(deps.notify).not.toHaveBeenCalled();
  });
});

describe('updateBreedingOutcomeAction — optional fields, blanks and kit updates', () => {
  it('saves every optional outcome field when the patch sets them', async () => {
    const deps = makeDeps();
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 1,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
      serviceFeeCents: 0,
      serviceFeeDirection: 'paid',
      ultrasoundDateIso: '2026-01-25',
      ultrasoundResult: 'Positive',
      ultrasoundFetalCount: 0,
      ultrasoundProjectedDueIso: '2026-01-30',
      litterWeightMilestones: [],
    });
    expect(ok).toBe(true);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as BreedingRecord;
    expect(saved.serviceFeeCents).toBe(0);
    expect(saved.serviceFeeDirection).toBe('paid');
    expect(saved.ultrasoundDateIso).toBe('2026-01-25');
    expect(saved.ultrasoundResult).toBe('Positive');
    expect(saved.ultrasoundFetalCount).toBe(0);
    expect(saved.ultrasoundProjectedDueIso).toBe('2026-01-30');
    expect(saved.litterWeightMilestones).toEqual([]);
  });

  it('records two stillborn kits with blank workspace names and the dam breeder as fallback', async () => {
    const deps = makeDeps({
      animals: [sire, { ...dam, breederName: 'Doe Breeder' } as Animal],
      speciesProfiles: [
        { ...makeSpeciesProfile('Rabbit'), recordStillbornOffspring: true } as WorkspaceSnapshot['speciesProfiles'][number],
      ],
      settings: { workspaceName: '', breederName: '' } as WorkspaceSnapshot['settings'],
    });
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 0,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    expect(ok).toBe(true);
    const stillborn = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(stillborn).toHaveLength(2);
    expect(stillborn.every((kit) => kit.ownerName === '' && kit.breederName === 'Doe Breeder')).toBe(true);
    expect((deps.notify as unknown as ReturnType<typeof vi.fn>)).toHaveBeenCalledWith(
      expect.stringContaining('2 stillborn records created')
    );
  });

  it('falls back to empty owner and breeder text when the settings and dam have none', async () => {
    const deps = makeDeps({
      animals: [sire, { ...dam, breederName: '' } as Animal],
      speciesProfiles: [
        { ...makeSpeciesProfile('Rabbit'), recordStillbornOffspring: true } as WorkspaceSnapshot['speciesProfiles'][number],
      ],
      settings: { workspaceName: '', breederName: '' } as WorkspaceSnapshot['settings'],
    });
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 2,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 1,
    });
    expect(ok).toBe(true);
    const kits = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(2);
    expect(kits.every((kit) => kit.ownerName === '' && kit.breederName === '')).toBe(true);
  });

  it('updates an existing litter kit without creating a new record', async () => {
    const existingKit = {
      id: 'kit-1',
      name: 'Doe Kit #1',
      tattoo: 'D1-K1',
      species: 'Rabbit',
      sex: 'Female',
      status: 'Kit',
      birthDateIso: '2026-01-30',
      sireId: 's1',
      damId: 'd1',
      notes: 'Auto-registered from Buck × Doe litter.',
      _rev: 1,
    } as Animal;
    const deps = makeDeps({
      animals: [sire, dam, existingKit],
      breedings: [breeding({ offspringCreated: false })],
    });
    const ok = await updateBreedingOutcomeAction(deps, breeding({ offspringCreated: false }), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 1,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 1,
    });
    expect(ok).toBe(true);
    const savedKits = (deps.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(savedKits).toHaveLength(1);
    expect(savedKits[0].id).toBe('kit-1');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('1 kit record updated'));
  });

  it('keeps the outcome when shifting is asked but no chore is stale', async () => {
    const deps = makeDeps({ tasks: [] });
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 2,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
      shiftPostBirthTasksToActualDate: true,
    });
    expect(ok).toBe(true);
    expect(deps.adapter.saveTasksBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Litter outcome saved.');
  });

  it('shifts two post-birth chores when a weaned outcome moves the birth date', async () => {
    const deps = makeDeps({
      tasks: [
        task({ id: 't1', category: 'Weaning', title: 'Wean kits: first litter', dueDateIso: '2026-03-01' }),
        task({ id: 't2', category: 'Weaning', title: 'Wean kits: first litter', dueDateIso: '2026-03-01' }),
      ],
    });
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Weaned',
      actualBirthDateIso: '2026-01-30',
      liveCount: 2,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 2,
      notes: '',
      registerJuniorCount: 0,
      shiftPostBirthTasksToActualDate: true,
    });
    expect(ok).toBe(true);
    const shifted = (deps.adapter.saveTasksBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceTask[];
    expect(shifted).toHaveLength(2);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('shifted 2 post-birth tasks to Jan 30, 2026')
    );
  });

  it('clears two pending chores and reports the plural when the breeding is marked missed', async () => {
    const deps = makeDeps({
      tasks: [
        task({ id: 't1', category: 'Nestbox', title: 'Check nestbox' }),
        task({ id: 't2', category: 'Nestbox', title: 'Check nestbox' }),
      ],
    });
    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Missed',
      actualBirthDateIso: '',
      liveCount: 0,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 0,
    });
    expect(ok).toBe(true);
    expect(deps.adapter.deleteTasksBatch).toHaveBeenCalledWith(['t1', 't2']);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('cleared 2 pending tasks'));
  });
});

describe('completeBreedingTaskWithOutcomeAction — branch arms', () => {
  it('refuses a palpation outcome whose result the app cannot read', async () => {
    const deps = makeDeps();
    const outcome = { kind: 'palpation_recorded', result: 'Unknown' } as unknown as Parameters<
      typeof completeBreedingTaskWithOutcomeAction
    >[2];
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), outcome);
    expect(ok).toBe(false);
    expect(deps.adapter.saveTask).not.toHaveBeenCalled();
  });

  it('clears two pending chores when a checkoff records a miss', async () => {
    const deps = makeDeps({
      tasks: [
        task({ id: 't2', category: 'Nestbox', title: 'Prepare nest box' }),
        task({ id: 't3', category: 'Nestbox', title: 'Prepare nest box' }),
      ],
    });
    const ok = await completeBreedingTaskWithOutcomeAction(deps, task({ id: 't1' }), {
      kind: 'missed',
    });
    expect(ok).toBe(true);
    expect(deps.adapter.deleteTasksBatch).toHaveBeenCalledWith(['t2', 't3']);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('cleared 2 pending tasks'));
  });

  it('saves a weaned outcome with notes and falls back through the stored dates', async () => {
    const withStoredWeaning = makeDeps({
      breedings: [
        breeding({
          status: 'Born',
          actualBirthDateIso: '2026-01-29',
          weanedDateIso: '2026-03-10',
        }),
      ],
    });
    expect(
      await completeBreedingTaskWithOutcomeAction(withStoredWeaning, task(), {
        kind: 'weaned',
        weaningDateIso: '',
        weanedCount: 2,
        notes: '  Weaned all  ',
      })
    ).toBe(true);
    const first = (withStoredWeaning.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as BreedingRecord;
    expect(first.weanedDateIso).toBe('2026-03-10');
    expect(first.notes).toContain('Weaned all');

    const withBirthOnly = makeDeps({
      breedings: [
        breeding({ status: 'Born', actualBirthDateIso: '2026-01-29', weanedDateIso: '' }),
      ],
    });
    await completeBreedingTaskWithOutcomeAction(withBirthOnly, task(), {
      kind: 'weaned',
      weaningDateIso: '',
      weanedCount: 2,
    });
    const second = (withBirthOnly.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as BreedingRecord;
    expect(second.weanedDateIso).toBe('2026-01-29');

    const withNoDates = makeDeps({
      breedings: [breeding({ status: 'Born', actualBirthDateIso: '', weanedDateIso: '' })],
    });
    await completeBreedingTaskWithOutcomeAction(withNoDates, task(), {
      kind: 'weaned',
      weaningDateIso: '',
      weanedCount: 2,
    });
    const third = (withNoDates.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as BreedingRecord;
    expect(third.weanedDateIso).toBe('');
  });

  it('uses the stored actual birth date or the expected due date when the birth date is blank', async () => {
    const storedActual = makeDeps({
      breedings: [breeding({ status: 'Bred', actualBirthDateIso: '2026-01-28' })],
    });
    expect(
      await completeBreedingTaskWithOutcomeAction(storedActual, task(), {
        kind: 'birth_recorded',
        actualBirthDateIso: '',
        liveCount: 2,
        stillbornCount: 0,
        shiftPostBirthTasks: false,
      })
    ).toBe(true);
    const first = (storedActual.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as BreedingRecord;
    expect(first.actualBirthDateIso).toBe('2026-01-28');

    const expectedDue = makeDeps({
      breedings: [breeding({ status: 'Bred', actualBirthDateIso: '', expectedDueDateIso: '2026-01-31' })],
    });
    expect(
      await completeBreedingTaskWithOutcomeAction(expectedDue, task(), {
        kind: 'birth_recorded',
        actualBirthDateIso: '',
        liveCount: 2,
        stillbornCount: 0,
        shiftPostBirthTasks: false,
      })
    ).toBe(true);
    const second = (expectedDue.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>)
      .mock.calls[0][0] as BreedingRecord;
    expect(second.actualBirthDateIso).toBe('2026-01-31');
  });

  it('shifts two post-birth chores on a birth checkoff and reports the plural', async () => {
    const deps = makeDeps({
      tasks: [
        task({ id: 't-wean-1', category: 'Weaning', title: 'Wean kits: Doe litter', dueDateIso: '2026-01-05' }),
        task({ id: 't-wean-2', category: 'Weaning', title: 'Wean kits: Doe litter', dueDateIso: '2026-01-05' }),
      ],
    });
    const ok = await completeBreedingTaskWithOutcomeAction(
      deps,
      task({ id: 't-birth', category: 'Birth Check', title: 'Check the litter' }),
      {
        kind: 'birth_recorded',
        actualBirthDateIso: '2026-01-30',
        liveCount: 3,
        stillbornCount: 0,
      }
    );
    expect(ok).toBe(true);
    const shifted = (deps.adapter.saveTasksBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as WorkspaceTask[];
    expect(shifted).toHaveLength(2);
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('& shifted 2 post-birth tasks.')
    );
  });
});

describe('useBreeding — saveImportedBreedings', () => {
  it('does nothing for an empty import list', async () => {
    const deps = makeDeps();
    const { result } = renderHook(() => useBreeding(deps));
    await result.current.saveImportedBreedings([]);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('saves imported breedings in one batch write and reloads once', async () => {
    const deps = makeDeps();
    const { result } = renderHook(() => useBreeding(deps));
    await result.current.saveImportedBreedings([
      breeding({ id: 'b1' }),
      breeding({ id: 'b2' }),
    ]);
    expect(deps.adapter.saveBreedingsBatch).toHaveBeenCalledWith([
      expect.objectContaining({ id: 'b1' }),
      expect.objectContaining({ id: 'b2' }),
    ]);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });

  it('falls back to single saves only when the adapter has no batch write', async () => {
    const deps = makeDeps();
    deps.adapter.saveBreedingsBatch = undefined;
    const { result } = renderHook(() => useBreeding(deps));
    await result.current.saveImportedBreedings([
      breeding({ id: 'b1' }),
      breeding({ id: 'b2' }),
    ]);
    expect(deps.adapter.saveBreeding).toHaveBeenCalledTimes(2);
    expect(deps.reloadFromAdapter).toHaveBeenCalledTimes(1);
  });
});

describe('kindling CSV import', () => {
  const HEADER =
    'Species,Sire,Dam,Bred_Date,Due_Date,Kindled_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes';
  let nextId = 0;
  const stamp = { nowIso: '2026-12-12T00:00:00.000Z', newId: () => `rec-${(nextId += 1)}` };

  it('imports a two-row file once, and says the same rows are already here the second time', async () => {
    const deps = makeDeps();
    const snap = deps.snapshotRef.current!;
    const file = [
      HEADER,
      'Rabbit,Buck,Doe,2025-03-01,2025-04-01,,Bred,0,0,0,0,',
      'Rabbit,Buck,Doe,2025-08-01,2025-09-01,2025-09-03,Born,5,1,0,4,',
    ].join('\r\n');

    const plan = planKindlingImport(file, snap.animals, snap.breedings, stamp);
    expect(plan).toMatchObject({ existing: 0, skipped: [] });
    expect(plan.records).toHaveLength(2);
    for (const record of plan.records) await deps.adapter.saveBreeding(record);

    expect(deps.adapter.saveBreeding).toHaveBeenCalledTimes(2);
    const saved = (deps.adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock.calls.map(
      (call) => call[0]
    );
    const again = planKindlingImport(file, snap.animals, [...snap.breedings, ...saved], stamp);
    expect(again.records).toHaveLength(0);
    expect(again.existing).toBe(2);
    expect(deps.adapter.saveBreeding).toHaveBeenCalledTimes(2);
  });

  it('refuses a kindling CSV with more rows than the shared CSV limit', () => {
    const deps = makeDeps();
    const snap = deps.snapshotRef.current!;
    const raw = `${HEADER}\n${'x\n'.repeat(200_001)}`;
    expect(() => planKindlingImport(raw, snap.animals, snap.breedings, stamp)).toThrow(
      /more than 200,000 rows/
    );
  });

  it('refuses a row whose sire is not in the herd and names the parent and the row', async () => {
    const deps = makeDeps();
    const snap = deps.snapshotRef.current!;
    const file = [HEADER, 'Rabbit,Rocket,Doe,2025-10-01,2025-11-01,,Bred,0,0,0,0,'].join('\r\n');

    const plan = planKindlingImport(file, snap.animals, snap.breedings, stamp);
    for (const record of plan.records) await deps.adapter.saveBreeding(record);

    expect(plan.records).toHaveLength(0);
    expect(plan.skipped).toEqual([{ line: 2, reason: 'sire "Rocket" is not in the herd' }]);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
  });
});

describe('PRE-BIRTH-DATE-KINDLING-1 — kindling before a parent birth', () => {
  const sireBorn = { ...sire, birthDateIso: '2026-01-01' } as Animal;
  const damBorn = { ...dam, birthDateIso: '2026-06-01' } as Animal;
  const badOutcome = {
    status: 'Born' as const,
    actualBirthDateIso: '2026-05-05',
    liveCount: 1,
    stillbornCount: 0,
    fosteredCount: 0,
    weanedCount: 0,
    notes: '',
    registerJuniorCount: 1,
  };
  const HEADER =
    'Species,Sire,Dam,Bred_Date,Due_Date,Kindled_Date,Status,Live_Born,Stillborn,Fostered,Weaned,Notes';
  const stamp = { nowIso: '2026-12-12T00:00:00.000Z', newId: () => 'rec-1' };

  it('refuses a litter outcome kindling before the dam birth and creates no kits', async () => {
    const deps = makeDeps({ animals: [sireBorn, damBorn] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), badOutcome);

    expect(ok).toBe(false);
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringMatching(/2026-05-05.*before its Dam Doe \(born 2026-06-01\)/)
    );
  });

  it('refuses a task checkoff birth outcome before the dam birth and leaves the task open', async () => {
    const deps = makeDeps({ animals: [sireBorn, damBorn] });

    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'birth_recorded',
      actualBirthDateIso: '2026-05-05',
      liveCount: 1,
      stillbornCount: 0,
    });

    expect(ok).toBe(false);
    expect(deps.adapter.saveTask).not.toHaveBeenCalled();
    expect(deps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(
      expect.stringMatching(/2026-05-05.*before its Dam Doe \(born 2026-06-01\)/)
    );
  });

  it('skips a kindling CSV row dated before the dam birth and names both dates', () => {
    const animals = [
      { ...sireBorn, name: 'Buck', tattoo: 'B1' } as Animal,
      { ...damBorn, name: 'Doe', tattoo: 'D1' } as Animal,
    ];
    const file = [
      HEADER,
      'Rabbit,Buck,Doe,2026-04-01,2026-05-02,2026-05-05,Born,1,0,0,0,',
    ].join('\r\n');

    const plan = planKindlingImport(file, animals, [], stamp);

    expect(plan.records).toHaveLength(0);
    expect(plan.skipped).toHaveLength(1);
    expect(plan.skipped[0].line).toBe(2);
    expect(plan.skipped[0].reason).toMatch(/2026-05-05.*before its Dam Doe \(born 2026-06-01\)/);
  });

  it('keeps a kindling on or after the dam birth date and a kindling before the sire birth refused', async () => {
    const deps = makeDeps({ animals: [sireBorn, damBorn] });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      ...badOutcome,
      actualBirthDateIso: '2026-06-01',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(true);
    expect(deps.adapter.saveBreeding).toHaveBeenCalledTimes(1);

    const lateSire = { ...sire, birthDateIso: '2026-06-02' } as Animal;
    const sireDeps = makeDeps({ animals: [lateSire, damBorn] });
    const refused = await updateBreedingOutcomeAction(sireDeps, breeding(), {
      ...badOutcome,
      actualBirthDateIso: '2026-06-01',
      registerJuniorCount: 0,
    });
    expect(refused).toBe(false);
    expect(sireDeps.adapter.saveBreeding).not.toHaveBeenCalled();
    expect(sireDeps.notify).toHaveBeenCalledWith(
      expect.stringMatching(/2026-06-01.*before its Sire Buck \(born 2026-06-02\)/)
    );
  });
});
