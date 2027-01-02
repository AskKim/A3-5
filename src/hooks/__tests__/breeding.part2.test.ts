/** @license SPDX-License-Identifier: AGPL-3.0-or-later */

// @vitest-environment jsdom

import { describe, expect, it, vi } from 'vitest';
import {
  breeding,
  completeBreedingTaskWithOutcomeAction,
  dam,
  makeDeps,
  makeSpeciesProfile,
  planKindlingImport,
  sire,
  task,
  updateBreedingOutcomeAction,
} from './breeding.helper';
import type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord } from './breeding.helper';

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
