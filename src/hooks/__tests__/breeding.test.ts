/** @license SPDX-License-Identifier: AGPL-3.0-or-later */

// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import {
  PENDING_KEEPER_ACTION_STORAGE_KEY,
  breeding,
  countHerdFilterTabCounts,
  dam,
  deleteBreedingAction,
  filterAndSortHerdAnimals,
  isAnimalActive,
  logBreedingAction,
  makeAnimal,
  makeDeps,
  makeEmptySnapshot,
  normalizeAnimalStatus,
  prepareHerdBossImport,
  promoteAgedKits,
  recalculateBreedingPostBirthTasksAction,
  sire,
  task,
  updateBreedingOutcomeAction,
  useBreeding,
} from './breeding.helper';
import type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord } from './breeding.helper';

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
