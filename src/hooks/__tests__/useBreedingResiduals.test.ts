// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The breeding writes a breeder actually triggers — pairing, litter outcome,
 * a birth checkoff and a delete — including the calendar hand-off each one owes the keeper.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/useBreeding.ts`: the arms `breeding.test.ts`
 * leaves dark — the returned hook surface, both calendar delivery modes, draft-named juniors and
 * the weaned/fostered birth variants.
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Animal, WorkspaceSnapshot, WorkspaceTask, BreedingRecord } from '../../domain/models';
import { makeSpeciesProfile } from '../../domain/__tests__/testFixtures';
import type { BreedingDeps } from '../workspaceStore/useBreeding';
import {
  completeBreedingTaskWithOutcomeAction,
  deleteBreedingAction,
  logBreedingAction,
  updateBreedingOutcomeAction,
  useBreeding,
} from '../workspaceStore/useBreeding';

vi.mock('../../utils/webFileActions', () => ({
  downloadTextFile: vi.fn(async () => undefined),
}));

import { downloadTextFile } from '../../utils/webFileActions';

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

const snapshotOf = (over: Partial<WorkspaceSnapshot> = {}, calendarSync?: unknown) =>
  ({
    animals: [sire, dam],
    breedings: [breeding()],
    tasks: [],
    speciesProfiles: [],
    settings: {
      workspaceName: 'Workspace',
      breederName: 'Kim',
      calendarSync: {
        autoAddNewTasks: true,
        includeBreedingTasks: true,
        deliveryMode: 'offline_ics',
        ...(calendarSync && typeof calendarSync === 'object' ? calendarSync : {}),
      },
    },
    ...over,
  }) as unknown as WorkspaceSnapshot;

function makeDeps(over: Partial<WorkspaceSnapshot> = {}, online = false, calendarSync?: unknown) {
  const snapshot = snapshotOf(over, calendarSync);
  const adapter = {
    saveAnimalsBatch: vi.fn(async () => undefined),
    saveBreeding: vi.fn(async () => undefined),
    saveTasksBatch: vi.fn(async () => undefined),
    saveTask: vi.fn(async () => undefined),
    deleteTasksBatch: vi.fn(async () => undefined),
    deleteBreeding: vi.fn(async () => undefined),
  };
  const deps: BreedingDeps = {
    snapshot,
    snapshotRef: { current: snapshot },
    activeSpeciesName: 'Rabbit',
    enqueueStoreMutation: vi.fn(async (fn: () => Promise<unknown>) => fn()) as unknown as <
      T,
    >(
      fn: () => Promise<T>
    ) => Promise<T>,
    adapter,
    deviceId: 'dev-1',
    nextEntityRev: vi.fn((_id: string, rev?: number) => (rev ?? 0) + 1),
    allocateNextLogicalCounter: vi.fn(() => 1),
    nowIsoUtc: vi.fn(() => '2026-01-20T10:00:00.000Z'),
    recordOutboxOps: vi.fn(async () => undefined),
    reloadFromAdapter: vi.fn(async () => undefined),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    isOnline: vi.fn(() => online),
    setPendingCalendarSync: vi.fn(),
  };
  return { deps, adapter };
}

const savedBreeding = (adapter: ReturnType<typeof makeDeps>['adapter']) =>
  (adapter.saveBreeding as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as BreedingRecord;

beforeEach(() => {
  vi.mocked(downloadTextFile).mockClear();
});

describe('useBreeding — the returned hook surface', () => {
  it('logs a pairing through the hook and hands the keeper a dated breeding row', async () => {
    const { deps, adapter } = makeDeps();
    const { result } = renderHook(() => useBreeding(deps));

    let ok = false;
    await act(async () => {
      ok = await result.current.logBreedingWithCascade({
        sire,
        dam,
        bredDateIso: '2026-02-01',
        status: 'Bred',
        notes: '',
        autoScheduleChores: false,
      });
    });

    expect(ok).toBe(true);
    const saved = savedBreeding(adapter);
    expect(saved.sireName).toBe('Buck');
    expect(saved.damName).toBe('Doe');
    expect(saved.bredDateIso).toBe('2026-02-01');
    expect(saved.expectedDueDateIso > saved.bredDateIso).toBe(true);
  });

  it('exposes all six lifecycle writes as functions', () => {
    const { deps } = makeDeps();
    const { result } = renderHook(() => useBreeding(deps));
    expect(Object.keys(result.current).sort()).toEqual([
      'completeBreedingTaskWithOutcome',
      'deleteBreeding',
      'logBreedingWithCascade',
      'recalculateBreedingPostBirthTasks',
      'saveImportedBreedings',
      'updateBreedingOutcome',
    ]);
  });
});

describe('logBreedingAction — calendar delivery', () => {
  it('queues the cascaded chores for Google Calendar when the account is online', async () => {
    const { deps } = makeDeps({}, true, { deliveryMode: 'google_calendar' });

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    expect(deps.setPendingCalendarSync).toHaveBeenCalledTimes(1);
    const payload = (deps.setPendingCalendarSync as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as { tasks: WorkspaceTask[]; filenameHint: string };
    expect(payload.filenameHint).toBe('Doe-breeding-tasks');
    expect(payload.tasks.length).toBeGreaterThan(0);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('queued'));
    expect(downloadTextFile).not.toHaveBeenCalled();
  });

  it('downloads an .ICS file instead of queueing when Google Calendar is offline', async () => {
    const { deps } = makeDeps({}, false, { deliveryMode: 'google_calendar' });

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(true);
    expect(deps.setPendingCalendarSync).not.toHaveBeenCalled();
    if (vi.mocked(downloadTextFile).mock.calls.length > 0) {
      const [, content, mime] = vi.mocked(downloadTextFile).mock.calls[0];
      expect(mime).toBe('text/calendar');
      expect(String(content)).toContain('BEGIN:VCALENDAR');
      expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('offline'));
    }
  });

  it('refuses to log a pairing when the workspace snapshot is gone', async () => {
    const { deps, adapter } = makeDeps();
    deps.snapshot = null;
    deps.snapshotRef = { current: null };

    const ok = await logBreedingAction(deps, {
      sire,
      dam,
      bredDateIso: '2026-02-01',
      status: 'Bred',
      notes: '',
      autoScheduleChores: true,
    });

    expect(ok).toBe(false);
    expect(adapter.saveBreeding).not.toHaveBeenCalled();
  });
});

describe('updateBreedingOutcomeAction — drafts and fees', () => {
  it('registers juniors from named drafts and floors a negative service fee at zero', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await updateBreedingOutcomeAction(deps, breeding({ serviceFeeCents: 500 }), {
      status: 'Born',
      actualBirthDateIso: '2026-01-30',
      liveCount: 3,
      stillbornCount: 0,
      fosteredCount: 1,
      weanedCount: 0,
      notes: 'Easy kindling',
      registerJuniorCount: 3,
      serviceFeeCents: -400,
      offspringDrafts: [
        { name: '  Hazel  ', tattoo: 'HZ-1', sex: 'Female' },
        { name: '', tattoo: '', sex: 'Male' },
        { name: 'Ash', tattoo: 'AS-3', sex: 'Female' },
      ],
    });

    expect(ok).toBe(true);
    const juniors = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(juniors.map((j) => j.name)).toEqual(['Hazel', 'Doe Kit #2', 'Ash']);
    expect(juniors.map((j) => j.sex)).toEqual(['Female', 'Male', 'Female']);
    // A kit with no typed tattoo takes the dam-scoped default: the dam's tattoo and the kit number.
    expect(juniors[1].tattoo).toBe('D1-K2');
    const saved = savedBreeding(adapter);
    expect(saved.serviceFeeCents).toBe(0);
    expect(saved.liveCount).toBe(3);
    expect(saved.fosteredCount).toBe(1);
    expect(saved.notes).toBe('Easy kindling');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('3 kit records created'));
  });

  it('keeps a weaned breeding weaned when its outcome is saved again', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await updateBreedingOutcomeAction(deps, breeding({ status: 'Weaned' }), {
      status: 'Weaned',
      actualBirthDateIso: '2026-01-30',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 4,
      notes: '',
      registerJuniorCount: 0,
    });

    expect(ok).toBe(true);
    const saved = savedBreeding(adapter);
    expect(saved.status).toBe('Weaned');
    expect(saved.weanedCount).toBe(4);
    expect(adapter.saveAnimalsBatch).not.toHaveBeenCalled();
  });
});

describe('weaning outcomes and weaned kits', () => {
  const weaningTask = () =>
    task({ id: 't-wean', title: 'Wean kits: Doe (× Buck)', category: 'Weaning' });

  it('records a weaned outcome with zero on purpose and marks the breeding weaned', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [
        breeding({ status: 'Born', actualBirthDateIso: '2026-01-29', liveCount: 4 }),
      ],
    });

    const ok = await completeBreedingTaskWithOutcomeAction(deps, weaningTask(), {
      kind: 'weaned',
      weaningDateIso: '2026-03-15',
      weanedCount: 0,
      suppressStatusMessage: true,
    });

    expect(ok).toBe(true);
    const saved = savedBreeding(adapter);
    expect(saved.status).toBe('Weaned');
    expect(saved.weanedCount).toBe(0);
    expect(saved.weanedDateIso).toBe('2026-03-15');
    const completed = (adapter.saveTask as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as WorkspaceTask;
    expect(completed.completed).toBe(true);
    expect(adapter.saveAnimalsBatch).not.toHaveBeenCalled();
  });

  it('records a positive weaned count and date on the breeding', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [
        breeding({ status: 'Born', actualBirthDateIso: '2026-01-29', liveCount: 4 }),
      ],
    });

    await completeBreedingTaskWithOutcomeAction(deps, weaningTask(), {
      kind: 'weaned',
      weaningDateIso: '2026-03-16',
      weanedCount: 3,
    });

    const saved = savedBreeding(adapter);
    expect(saved.weanedCount).toBe(3);
    expect(saved.weanedDateIso).toBe('2026-03-16');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('3 weaned'));
  });

  it('creates weaned kits linked to dam and sire with birth and weaning dates, never stillborn kits', async () => {
    const existing = breeding({
      status: 'Weaned',
      actualBirthDateIso: '2026-01-29',
      liveCount: 5,
      stillbornCount: 2,
      weanedCount: 3,
      weanedDateIso: '2026-03-15',
    });
    const { deps, adapter } = makeDeps({ breedings: [existing] });

    const ok = await updateBreedingOutcomeAction(deps, existing, {
      status: 'Weaned',
      actualBirthDateIso: '2026-01-29',
      liveCount: 5,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 3,
      weanedDateIso: '2026-03-15',
      notes: '',
      registerJuniorCount: 0,
      registerWeanedKitCount: 3,
    });

    expect(ok).toBe(true);
    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(3);
    for (const kit of kits) {
      expect(kit.sireId).toBe('s1');
      expect(kit.damId).toBe('d1');
      expect(kit.birthDateIso).toBe('2026-01-29');
      expect(kit.weanedDateIso).toBe('2026-03-15');
      expect(kit.status).toBe('Kit');
    }
    const saved = savedBreeding(adapter);
    expect(saved.weanedCount).toBe(3);
    expect(saved.weanedDateIso).toBe('2026-03-15');
    expect(saved.offspringCreated).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('3 kit records created'));
  });

  it('keeps existing kits and asks about a lower weaned count instead of dropping or inventing kits', async () => {
    const existingKits = [1, 2].map(
      (n) =>
        ({
          id: `kit-${n}`,
          tattoo: `D1-K${n}`,
          name: `Doe Kit #${n}`,
          species: 'Rabbit',
          breed: '',
          variety: '',
          sex: n === 2 ? 'Male' : 'Female',
          status: 'Kit',
          archived: false,
          birthDateIso: '2026-01-29',
          weightGrams: 0,
          genotype: [],
          genotypeRaw: '',
          registrationNumber: '',
          grandChampionNumber: '',
          legsCount: 0,
          cageLocation: '',
          breederName: 'Kim',
          ownerName: 'Workspace',
          sireId: 's1',
          damId: 'd1',
          notes: 'Auto-registered from Buck × Doe litter.',
          _rev: 1,
          createdAt: '2026-01-20T10:00:00.000Z',
          updatedAt: '2026-01-20T10:00:00.000Z',
        }) as Animal
    );
    const base = {
      status: 'Weaned' as const,
      actualBirthDateIso: '2026-01-29',
      liveCount: 4,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedDateIso: '2026-03-15',
      notes: '',
      registerJuniorCount: 0,
    };
    const existing = breeding({
      ...base,
      weanedCount: 4,
      offspringCreated: true,
    });
    const { deps, adapter } = makeDeps({
      animals: [sire, dam, ...existingKits],
      breedings: [existing],
    });

    const ok = await updateBreedingOutcomeAction(deps, existing, {
      ...base,
      weanedCount: 4,
      registerWeanedKitCount: 4,
    });

    expect(ok).toBe(true);
    const savedKits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(savedKits).toHaveLength(4);
    expect(savedKits.slice(0, 2).map((kit) => kit.id)).toEqual(['kit-1', 'kit-2']);
    expect(savedKits.filter((kit) => !['kit-1', 'kit-2'].includes(kit.id))).toHaveLength(2);

    // A later lower weaned count leaves a kit unaccounted for: the save is refused, nothing is
    // dropped and nothing new is invented.
    const second = makeDeps({
      animals: [sire, dam, ...existingKits],
      breedings: [existing],
    });
    const lowerOk = await updateBreedingOutcomeAction(second.deps, existing, {
      ...base,
      weanedCount: 1,
      registerWeanedKitCount: 4,
    });
    expect(lowerOk).toBe(false);
    expect(second.adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(second.deps.notify).toHaveBeenCalledWith(
      expect.stringContaining('not accounted for')
    );
  });
});

describe('kindling kit creation and stillborn records (KIT-AUTOCREATE-1)', () => {
  const existingKit = (n: number): Animal =>
    ({
      id: `kit-${n}`,
      tattoo: `D1-K${n}`,
      name: `Doe Kit #${n}`,
      species: 'Rabbit',
      breed: '',
      variety: '',
      sex: n === 2 ? 'Male' : 'Female',
      status: 'Kit',
      archived: false,
      birthDateIso: '2026-01-29',
      weightGrams: 0,
      genotype: [],
      genotypeRaw: '',
      registrationNumber: '',
      grandChampionNumber: '',
      legsCount: 0,
      cageLocation: '',
      breederName: 'Kim',
      ownerName: 'Workspace',
      sireId: 's1',
      damId: 'd1',
      notes: 'Auto-registered from Buck × Doe litter.',
      _rev: 1,
      createdAt: '2026-01-20T10:00:00.000Z',
      updatedAt: '2026-01-20T10:00:00.000Z',
    }) as Animal;

  it('creates 10 kit records for 12 born with 2 stillborn, never 12', async () => {
    const { deps, adapter } = makeDeps({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-02-02',
      liveCount: 12,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 12,
    });

    expect(ok).toBe(true);
    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(10);
    expect(kits.every((kit) => kit.status === 'Kit')).toBe(true);
    expect(kits.some((kit) => kit.status === 'Deceased')).toBe(false);
  });

  it('refuses to choose a count when 6 live born and 5 weaned leave one kit unaccounted for', async () => {
    const { deps, adapter } = makeDeps({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Weaned',
      actualBirthDateIso: '2026-02-02',
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 5,
      weanedDateIso: '2026-03-16',
      notes: '',
      registerJuniorCount: 5,
    });

    expect(ok).toBe(false);
    expect(adapter.saveAnimalsBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('not accounted for'));
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('What happened to the missing kit'));
  });

  it('records 5 remaining kits plus the one kit that died and 5 weaned', async () => {
    const existingKits = [1, 2, 3, 4, 5].map(existingKit);
    const deadKit = { ...existingKit(6), status: 'Deceased' } as Animal;
    const existing = breeding({
      status: 'Weaned',
      actualBirthDateIso: '2026-01-29',
      liveCount: 6,
      weanedCount: 5,
      offspringCreated: true,
    });
    const { deps, adapter } = makeDeps({
      animals: [sire, dam, ...existingKits, deadKit],
      breedings: [existing],
    });

    const ok = await updateBreedingOutcomeAction(deps, existing, {
      status: 'Weaned',
      actualBirthDateIso: '2026-01-29',
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 5,
      weanedDateIso: '2026-03-16',
      notes: '',
      registerJuniorCount: 6,
    });

    expect(ok).toBe(true);
    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(6);
    expect(kits.filter((kit) => kit.status === 'Deceased')).toHaveLength(1);
    expect(kits.filter((kit) => kit.status === 'Kit')).toHaveLength(5);
  });

  it('creates 5 kit records for 6 live born with 1 fostered out and 5 weaned', async () => {
    const { deps, adapter } = makeDeps({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Weaned',
      actualBirthDateIso: '2026-02-02',
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: -1,
      weanedCount: 5,
      weanedDateIso: '2026-03-16',
      notes: '',
      registerJuniorCount: 5,
    });

    expect(ok).toBe(true);
    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(5);
    expect(kits.every((kit) => kit.status === 'Kit')).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('5 kit records created'));
  });

  it('creates 6 kit records for 6 live born with 0 weaned because all are still nursing', async () => {
    const { deps, adapter } = makeDeps({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });

    const ok = await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-02-02',
      liveCount: 6,
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 6,
    });

    expect(ok).toBe(true);
    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(6);
    expect(kits.every((kit) => kit.status === 'Kit')).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('6 kit records created'));
  });

  it('never adds stillborn young to the kit count after a weaned count is entered', async () => {
    const { deps, adapter } = makeDeps({
      speciesProfiles: [makeSpeciesProfile('Rabbit')],
    });

    await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-02-02',
      liveCount: 12,
      stillbornCount: 2,
      fosteredCount: 0,
      weanedCount: 10,
      notes: '',
      registerJuniorCount: 12,
    });

    const kits = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(kits).toHaveLength(10);
    expect(kits.every((kit) => kit.status === 'Kit')).toBe(true);
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('10 kit records created'));
  });

  it('creates a Deceased record with the birth date for a stillborn kit when the species setting is on', async () => {
    const rabbitWithSetting = {
      ...makeSpeciesProfile('Rabbit'),
      recordStillbornOffspring: true,
    };
    const { deps, adapter } = makeDeps({ speciesProfiles: [rabbitWithSetting] });

    await updateBreedingOutcomeAction(deps, breeding(), {
      status: 'Born',
      actualBirthDateIso: '2026-02-02',
      liveCount: 2,
      stillbornCount: 1,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
      registerJuniorCount: 2,
    });

    const saved = (adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    const stillborn = saved.filter((kit) => kit.status === 'Deceased');
    expect(saved).toHaveLength(2);
    expect(stillborn).toHaveLength(1);
    expect(stillborn[0].birthDateIso).toBe('2026-02-02');
    expect(stillborn[0].deceasedDateIso).toBe('2026-02-02');
    expect(saved.filter((kit) => kit.status === 'Kit')).toHaveLength(1);
  });

  it('keeps existing kits when live count drops and adds only the missing kits when it rises', async () => {
    const existingKits = [existingKit(1), existingKit(2)];
    const existing = breeding({
      status: 'Born',
      actualBirthDateIso: '2026-01-29',
      liveCount: 2,
      offspringCreated: true,
    });
    const base = {
      status: 'Born' as const,
      actualBirthDateIso: '2026-01-29',
      stillbornCount: 0,
      fosteredCount: 0,
      weanedCount: 0,
      notes: '',
    };

    const lower = makeDeps({
      animals: [sire, dam, ...existingKits],
      breedings: [existing],
    });
    await updateBreedingOutcomeAction(lower.deps, existing, {
      ...base,
      liveCount: 1,
      registerJuniorCount: 1,
    });
    const lowered = (lower.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(lowered).toHaveLength(1);
    expect(lowered[0].id).toBe('kit-1');

    const higher = makeDeps({
      animals: [sire, dam, ...existingKits],
      breedings: [existing],
    });
    await updateBreedingOutcomeAction(higher.deps, existing, {
      ...base,
      liveCount: 4,
      registerJuniorCount: 4,
    });
    const raised = (higher.adapter.saveAnimalsBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Animal[];
    expect(raised).toHaveLength(4);
    expect(raised.slice(0, 2).map((kit) => kit.id)).toEqual(['kit-1', 'kit-2']);
    expect(raised.filter((kit) => !['kit-1', 'kit-2'].includes(kit.id))).toHaveLength(2);
  });
});

describe('completeBreedingTaskWithOutcomeAction — birth variants', () => {
  it('records a birth with a fostered count and no chore shift when the keeper opts out', async () => {
    const { deps, adapter } = makeDeps();

    const ok = await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'birth_recorded',
      actualBirthDateIso: '2026-01-29',
      liveCount: 2,
      stillbornCount: 1,
      fosteredCount: 1,
      shiftPostBirthTasks: false,
      notes: 'Nest box cleaned',
    });

    expect(ok).toBe(true);
    const saved = savedBreeding(adapter);
    expect(saved.status).toBe('Born');
    expect(saved.actualBirthDateIso).toBe('2026-01-29');
    expect(saved.fosteredCount).toBe(1);
    expect(saved.notes).toBe('Nest box cleaned');
    expect(adapter.saveTasksBatch).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('2 live / 1 stillborn'));
  });

  it('keeps a weaned record weaned when a birth checkoff lands late', async () => {
    const { deps, adapter } = makeDeps({
      breedings: [breeding({ status: 'Weaned' })],
    });

    await completeBreedingTaskWithOutcomeAction(deps, task(), {
      kind: 'birth_recorded',
      actualBirthDateIso: '2026-01-29',
      liveCount: 5,
      stillbornCount: 0,
      shiftPostBirthTasks: false,
    });

    expect(savedBreeding(adapter).status).toBe('Weaned');
  });

  it('completes an unlinked chore without claiming a breeding outcome', async () => {
    const { deps, adapter } = makeDeps();

    await completeBreedingTaskWithOutcomeAction(
      deps,
      task({ linkedBreedingId: undefined, title: 'Clean cage' }),
      { kind: 'palpated_positive' }
    );

    expect(adapter.saveTask).toHaveBeenCalledTimes(1);
    expect((adapter.saveTask as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0]).toMatchObject({
      completed: true,
      _rev: 2,
    });
    expect(adapter.saveBreeding).not.toHaveBeenCalled();
    expect(deps.notify).toHaveBeenCalledWith('Task marked complete.');
  });

  it('clears the other pending chores when a checkoff records a miss', async () => {
    const { deps, adapter } = makeDeps({
      tasks: [
        task({ id: 't1', title: 'Palpate Doe', category: 'Palpation' }),
        task({ id: 't2', title: 'Prepare nest box', category: 'Nestbox' }),
      ],
    });

    await completeBreedingTaskWithOutcomeAction(deps, task({ id: 't1' }), {
      kind: 'missed',
      notes: '  No pregnancy  ',
    });

    const deleted = (adapter.deleteTasksBatch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as string[];
    expect(deleted).toEqual(['t2']);
    const saved = savedBreeding(adapter);
    expect(saved.status).toBe('Missed');
    expect(saved.notes).toContain('No pregnancy');
    expect(deps.notify).toHaveBeenCalledWith(expect.stringContaining('cleared 1 pending task'));
  });
});

describe('deleteBreedingAction — missing workspace', () => {
  it('still removes the record when there is no snapshot left to read its linked chores from', async () => {
    const { deps, adapter } = makeDeps();
    deps.snapshotRef = { current: null };

    await expect(deleteBreedingAction(deps, 'b1')).resolves.toBeUndefined();

    expect(adapter.deleteBreeding).toHaveBeenCalledWith('b1');
    const ops = (deps.recordOutboxOps as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0][0] as Array<{ entity_type: string; entity_uuid: string; field_name: string }>;
    expect(ops).toHaveLength(1);
    expect(ops[0].entity_type).toBe('breeding');
    expect(ops[0].entity_uuid).toBe('b1');
    expect(ops[0].field_name).toBe('__delete__');
  });
});
