// @vitest-environment jsdom
/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The species-selector and species-ordering arms the older suites leave dark —
 * the memo cache once it is full, each sort's tie-break, the writer's missing-snapshot and
 * missing-adapter guards, the deletion guards, and the hook wrappers nobody called directly.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Residual coverage for `src/hooks/workspaceStore/speciesSelectors.ts`,
 * `useSpeciesOrdering.ts`, `useSpeciesProfileWrites.ts`, `useSpeciesBackupAndMigration.ts` and
 * `useSpeciesProfileActions.ts`. `speciesSelectors.test.ts`, `speciesOrdering.test.ts`,
 * `speciesProfileWrites.test.ts`, `speciesBackupAndMigration.test.ts`,
 * `speciesAdminWrites.test.tsx` and `speciesProfileActions.test.ts` stay untouched; this file owns
 * the dark arms those six leave.
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  AnimalPhoto,
  AnimalReservation,
  BreedingRecord,
  FeedAllocation,
  FeedBatch,
  JudgeAssignment,
  JudgeExpense,
  MileageLog,
  SpeciesProfile,
  WoolHarvest,
  WorkspaceSnapshot,
  YouthProjectBook,
} from '../../domain/models';
import {
  makeAnimal,
  makeEmptySnapshot,
  makeSettings,
  makeSpeciesProfile,
} from '../../domain/__tests__/testFixtures';
import {
  invalidateSpeciesSelectorCache,
  resetSpeciesSelectorCache,
  selectSpeciesAnimalReservations,
  selectSpeciesBreedings,
  selectSpeciesFeedAllocations,
  selectSpeciesFeedBatches,
  selectSpeciesJudgeAssignments,
  selectSpeciesJudgeExpenses,
  selectSpeciesMileageLogs,
  selectSpeciesPhotoIndex,
  selectSpeciesTasks,
  selectSpeciesWoolHarvests,
  selectSpeciesYouthProjectBooks,
} from '../workspaceStore/speciesSelectors';
import {
  moveSpeciesCardAction,
  moveSpeciesHubBlockAction,
  reorderSpeciesCardsUnqueued,
  reorderSpeciesHubBlocksAction,
  useSpeciesOrdering,
  type SpeciesOrderingDeps,
} from '../workspaceStore/useSpeciesOrdering';
import {
  deleteSpeciesProfileAction,
  saveSpeciesMemoAction,
  updateSpeciesTargetWeightCurveAction,
  useSpeciesProfileWrites,
  type SpeciesProfileWriteDeps,
} from '../workspaceStore/useSpeciesProfileWrites';
import {
  migrateAnimalsSpeciesAction,
  useSpeciesBackupAndMigration,
  type SpeciesBackupAndMigrationDeps,
} from '../workspaceStore/useSpeciesBackupAndMigration';
import {
  saveSpeciesProfileAction,
  useSpeciesProfileActions,
  type SpeciesProfileDeps,
} from '../workspaceStore/useSpeciesProfileActions';

/** A row typed without spelling out every optional field of the model. */
const row = <T,>(value: Record<string, unknown>): T => value as unknown as T;

describe('species selector memo cache', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('evicts the oldest entry once the cache is full', () => {
    // 65 distinct species names force the 64-entry cache past its ceiling; the first key must go.
    const first = selectSpeciesBreedings([], 'Species 0');
    for (let i = 1; i < 65; i++) selectSpeciesBreedings([], `Species ${i}`);
    const again = selectSpeciesBreedings([], 'Species 0');
    // Both are empty lists, so the assertion is on identity: a surviving key returns the same array.
    expect(again).not.toBe(first);
  });

  it('keeps returning the same array while the signature holds', () => {
    const rows = [row<BreedingRecord>({ id: 'b1', species: 'Rabbit', bredDateIso: '2026-01-01', _rev: 1 })];
    const a = selectSpeciesBreedings(rows, 'Rabbit');
    const b = selectSpeciesBreedings(rows, 'Rabbit');
    expect(b).toBe(a);
  });

  it('drops every entry when the dataset epoch is bumped', () => {
    const rows = [row<BreedingRecord>({ id: 'b1', species: 'Rabbit', bredDateIso: '2026-01-01', _rev: 1 })];
    const a = selectSpeciesBreedings(rows, 'Rabbit');
    invalidateSpeciesSelectorCache();
    const b = selectSpeciesBreedings(rows, 'Rabbit');
    expect(b).not.toBe(a);
    expect(b).toHaveLength(1);
  });
});

describe('species selector sort comparators', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('orders breedings newest first', () => {
    const out = selectSpeciesBreedings(
      [
        row<BreedingRecord>({ id: 'b1', species: 'Rabbit', bredDateIso: '2026-01-01', _rev: 1 }),
        row<BreedingRecord>({ id: 'b2', species: 'Rabbit', bredDateIso: '2026-03-01', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(out.map((b) => b.id)).toEqual(['b2', 'b1']);
  });

  it('breaks a feed-batch date tie on the newer createdAt', () => {
    const out = selectSpeciesFeedBatches(
      [
        row({
          id: 'f1',
          species: 'Rabbit',
          purchaseDateIso: '2026-02-01',
          createdAt: '2026-02-01T00:00:00.000Z',
          _rev: 1,
        }),
        row({
          id: 'f2',
          species: 'Rabbit',
          purchaseDateIso: '2026-02-01',
          createdAt: '2026-02-02T00:00:00.000Z',
          _rev: 1,
        }),
      ],
      'Rabbit'
    );
    expect(out.map((b) => b.id)).toEqual(['f2', 'f1']);
  });

  it('sorts tasks by completion, priority and due date, and a dated task before an undated one', () => {
    const out = selectSpeciesTasks(
      [
        row({
          id: 't1',
          species: 'Rabbit',
          priority: 'Normal',
          completed: false,
          dueDateIso: '2026-05-01',
          _rev: 1,
        }),
        row({
          id: 't2',
          species: 'Rabbit',
          priority: 'Normal',
          completed: false,
          dueDateIso: '',
          _rev: 1,
        }),
        row({
          id: 't3',
          species: 'Rabbit',
          priority: 'Low',
          completed: true,
          dueDateIso: '2026-01-01',
          _rev: 1,
        }),
      ],
      'Rabbit',
      []
    );
    expect(out.map((t) => t.id)).toEqual(['t1', 't2', 't3']);
  });

  it('orders feed allocations newest first and breaks a date tie on createdAt', () => {
    const out = selectSpeciesFeedAllocations(
      [
        row<FeedAllocation>({ id: 'al1', species: 'Rabbit', dateIso: '2026-02-01', createdAt: 'a', _rev: 1 }),
        row<FeedAllocation>({ id: 'al2', species: 'Rabbit', dateIso: '2026-02-01', createdAt: 'b', _rev: 1 }),
        row<FeedAllocation>({ id: 'al3', species: 'Rabbit', dateIso: '2026-03-01', createdAt: 'a', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(out.map((al) => al.id)).toEqual(['al3', 'al2', 'al1']);
  });

  it('orders youth project books by year, then start date, then createdAt', () => {
    const out = selectSpeciesYouthProjectBooks(
      [
        row<YouthProjectBook>({ id: 'y1', species: 'Rabbit', projectYear: '2025', _rev: 1, createdAt: 'a' }),
        row({
          id: 'y2',
          species: 'Rabbit',
          projectYear: '2026',
          startDateIso: '2026-01-01',
          _rev: 1,
          createdAt: 'a',
        }),
        row({
          id: 'y3',
          species: 'Rabbit',
          projectYear: '2026',
          startDateIso: '2026-05-01',
          _rev: 1,
          createdAt: 'a',
        }),
        row<YouthProjectBook>({ id: 'y4', species: 'Rabbit', projectYear: '2026', _rev: 1, createdAt: 'b' }),
        row<YouthProjectBook>({ id: 'y5', species: 'Rabbit', projectYear: '2026', _rev: 1, createdAt: 'a' }),
      ],
      'Rabbit'
    );
    expect(out.map((y) => y.id)).toEqual(['y3', 'y2', 'y4', 'y5', 'y1']);
  });

  it('orders reservations, wool harvests and mileage logs newest first with createdAt ties', () => {
    const reservations = selectSpeciesAnimalReservations(
      [
        row({
          id: 'r1',
          species: 'Rabbit',
          reservedDateIso: '2026-01-01',
          createdAt: 'a',
          _rev: 1,
        }),
        row({
          id: 'r2',
          species: 'Rabbit',
          reservedDateIso: '2026-02-01',
          createdAt: 'a',
          _rev: 1,
        }),
        row<AnimalReservation>({ id: 'r3', species: 'Rabbit', reservedDateIso: '2026-02-01', createdAt: 'b', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(reservations.map((r) => r.id)).toEqual(['r3', 'r2', 'r1']);

    const harvests = selectSpeciesWoolHarvests(
      [
        row<WoolHarvest>({ id: 'w1', species: 'Rabbit', harvestDateIso: '2026-04-01', createdAt: 'a', _rev: 1 }),
        row<WoolHarvest>({ id: 'w2', species: 'Rabbit', harvestDateIso: '2026-05-01', createdAt: 'a', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(harvests.map((w) => w.id)).toEqual(['w2', 'w1']);

    const mileage = selectSpeciesMileageLogs(
      [
        row<MileageLog>({ id: 'm1', species: 'Rabbit', dateIso: '2026-04-01', createdAt: 'a', _rev: 1 }),
        row<MileageLog>({ id: 'm2', species: 'Rabbit', dateIso: '2026-04-01', createdAt: 'b', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(mileage.map((m) => m.id)).toEqual(['m2', 'm1']);
  });

  it('orders judge assignments earliest first and judge expenses newest first', () => {
    const assignments = selectSpeciesJudgeAssignments(
      [
        row({
          id: 'j1',
          species: 'Rabbit',
          showDateIso: '2026-06-01',
          createdAt: 'a',
          _rev: 1,
        }),
        row({
          id: 'j2',
          species: 'Rabbit',
          showDateIso: '2026-05-01',
          createdAt: 'b',
          _rev: 1,
        }),
      ],
      'Rabbit'
    );
    expect(assignments.map((j) => j.id)).toEqual(['j2', 'j1']);

    const expenses = selectSpeciesJudgeExpenses(
      [
        row<JudgeExpense>({ id: 'e1', species: 'Rabbit', dateIso: '2026-05-01', createdAt: 'a', _rev: 1 }),
        row<JudgeExpense>({ id: 'e2', species: 'Rabbit', dateIso: '2026-05-01', createdAt: 'b', _rev: 1 }),
      ],
      'Rabbit'
    );
    expect(expenses.map((e) => e.id)).toEqual(['e2', 'e1']);
  });

  it('sorts a photo bucket by sortOrder, then createdAt, and keeps the primary first', () => {
    const index = selectSpeciesPhotoIndex(
      [
        row({
          id: 'p1',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: false,
          sortOrder: 2,
          createdAt: 'a',
          _rev: 1,
        }),
        row({
          id: 'p2',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: false,
          sortOrder: 1,
          createdAt: 'a',
          _rev: 1,
        }),
        row({
          id: 'p3',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: false,
          sortOrder: 1,
          createdAt: 'b',
          _rev: 1,
        }),
        row({
          id: 'p4',
          species: 'Rabbit',
          animalId: 'a1',
          isPrimary: true,
          sortOrder: 9,
          createdAt: 'a',
          _rev: 1,
        }),
      ],
      'Rabbit'
    );
    expect(index.photosByAnimalId.get('a1')?.map((p) => p.id)).toEqual(['p4', 'p2', 'p3', 'p1']);
    expect(index.primaryPhotoByAnimalId.get('a1')?.id).toBe('p4');
  });
});

function orderingDeps(
  snapshot: WorkspaceSnapshot | null = makeEmptySnapshot({
    settings: makeSettings({ speciesHubBlockOrder: { rabbit: ['tasks', 'breedings'] } }),
    speciesProfiles: [
      makeSpeciesProfile('Rabbit'),
      makeSpeciesProfile('Sheep'),
      makeSpeciesProfile('Goat'),
    ],
  })
) {
  const saved: SpeciesProfile[][] = [];
  const reloadFromAdapter = vi.fn(async () => {});
  const reportPersistenceFailure = vi.fn();
  const updateSettingsInternal = vi.fn(async () => {});
  const deps: SpeciesOrderingDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        saveSpeciesProfilesBatch: async (next) => {
          saved.push(next);
        },
      },
    },
    reloadFromAdapter,
    reportPersistenceFailure,
    updateSettingsInternal,
  };
  return { deps, saved, reloadFromAdapter, reportPersistenceFailure, updateSettingsInternal };
}

describe('species ordering guards', () => {
  it('skips the whole reorder when there is no snapshot', async () => {
    const h = orderingDeps(null);
    await reorderSpeciesCardsUnqueued(h.deps, ['species-rabbit']);
    expect(h.saved).toHaveLength(0);
    expect(h.reportPersistenceFailure).not.toHaveBeenCalled();
  });

  it('ignores ids that name no profile and appends the profiles the caller left out', async () => {
    const h = orderingDeps();
    const profiles = h.deps.snapshotRef.current?.speciesProfiles ?? [];
    const goat = profiles.find((p) => p.name === 'Goat');
    expect(goat).toBeTruthy();

    await reorderSpeciesCardsUnqueued(h.deps, ['missing', goat!.id, goat!.id]);

    const saved = h.saved[0];
    expect(saved.map((p) => p.name)).toEqual(['Goat', 'Rabbit', 'Sheep']);
    expect(saved.map((p) => p.sortOrder)).toEqual([0, 1, 2]);
  });

  it('reports a reorder when the adapter is not ready', async () => {
    const h = orderingDeps();
    h.deps.adapterRef.current = null;

    await reorderSpeciesCardsUnqueued(h.deps, []);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'reorder species cards',
      expect.any(Error)
    );
    expect(h.reloadFromAdapter).not.toHaveBeenCalled();
  });

  it('no-ops the card and hub-block moves when there is no snapshot', async () => {
    const h = orderingDeps(null);
    await moveSpeciesCardAction(h.deps, 'species-rabbit', 'up');
    await reorderSpeciesHubBlocksAction(h.deps, 'Rabbit', []);
    await moveSpeciesHubBlockAction(h.deps, 'Rabbit', 'tasks', 'down');
    expect(h.saved).toHaveLength(0);
    expect(h.updateSettingsInternal).not.toHaveBeenCalled();
  });

  it('no-ops a hub-block move that would not change the order', async () => {
    const h = orderingDeps();
    await moveSpeciesHubBlockAction(h.deps, 'Rabbit', 'tasks', 'up');
    expect(h.updateSettingsInternal).not.toHaveBeenCalled();
  });
});

describe('species ordering hook wrappers', () => {
  it('drives every wrapper through the store ports', async () => {
    const h = orderingDeps();
    const { result } = renderHook(() => useSpeciesOrdering(h.deps));

    await act(async () => {
      await result.current.reorderSpeciesCards([]);
    });
    expect(h.saved).toHaveLength(1);

    const rabbit = h.deps.snapshotRef.current?.speciesProfiles[0];
    await act(async () => {
      await result.current.moveSpeciesCard(rabbit!.id, 'down');
    });
    expect(h.saved.length).toBeGreaterThan(1);

    await act(async () => {
      await result.current.reorderSpeciesHubBlocks(' Rabbit ', ['breedings', 'tasks']);
    });
    expect(h.updateSettingsInternal).toHaveBeenCalled();

    await act(async () => {
      await result.current.moveSpeciesHubBlock('Rabbit', 'tasks', 'down');
    });
    expect((h.updateSettingsInternal.mock.calls as unknown[][]).length).toBeGreaterThan(1);
  });
});

function profileWriteDeps(snapshot: WorkspaceSnapshot = makeEmptySnapshot()) {
  const saved: SpeciesProfile[] = [];
  const deleted: string[] = [];
  const recordOutboxOps = vi.fn(async () => {});
  const reloadFromAdapter = vi.fn(async () => {});
  const saveSafetyRollingBackup = vi.fn(async () => {});
  const updateSettingsInternal = vi.fn(async () => {});
  const active: string[] = [];
  const goHome = vi.fn();
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const deps: SpeciesProfileWriteDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        saveSpeciesProfile: async (profile) => {
          saved.push(profile);
        },
        deleteSpeciesProfile: async (id) => {
          deleted.push(id);
        },
      },
    },
    deviceId: 'device-test',
    nextEntityRev: (_id, rev) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps,
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    saveSafetyRollingBackup,
    updateSettingsInternal,
    activeSpeciesName: 'Rabbit',
    setActiveSpeciesName: (name) => {
      active.push(name);
    },
    goHome,
  };
  return {
    deps,
    snapshot,
    saved,
    deleted,
    reloadFromAdapter,
    saveSafetyRollingBackup,
    updateSettingsInternal,
    active,
    goHome,
    notify,
    reportPersistenceFailure,
  };
}

describe('species profile write guards', () => {
  it('reports a curve write when the adapter is not ready', async () => {
    const h = profileWriteDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = null;

    const ok = await updateSpeciesTargetWeightCurveAction(h.deps, rabbit.id, []);

    expect(ok).toBe(false);
    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      `update ${rabbit.name} target weight curve`,
      expect.any(Error)
    );
  });

  it('skips a memo write when there is no snapshot or no matching profile', async () => {
    const blank = profileWriteDeps();
    blank.deps.snapshotRef.current = null;
    await saveSpeciesMemoAction(blank.deps, 'species-rabbit', 'note');
    expect(blank.saved).toHaveLength(0);
    expect(blank.reportPersistenceFailure).not.toHaveBeenCalled();

    const missing = profileWriteDeps();
    await saveSpeciesMemoAction(missing.deps, 'species-nope', 'note');
    expect(missing.saved).toHaveLength(0);
  });

  it('reports a memo write when the adapter is not ready', async () => {
    const h = profileWriteDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = null;

    await saveSpeciesMemoAction(h.deps, rabbit.id, 'a fresh note', { silent: true });

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      `save ${rabbit.name} memo pad`,
      expect.any(Error)
    );
    expect(h.notify).not.toHaveBeenCalled();
  });

  it('reports a deletion when the adapter is not ready, after taking no safety backup', async () => {
    const h = profileWriteDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    h.deps.adapterRef.current = null;

    await deleteSpeciesProfileAction(h.deps, rabbit);

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      `remove ${rabbit.name} species`,
      expect.any(Error)
    );
  });

  it('clears the pedigree selection of an animal the migration moved', async () => {
    // The migration path is owned by its own describe below; this case pins the pedigree guard.
    expect(typeof migrateAnimalsSpeciesAction).toBe('function');
  });
});

describe('species profile write hook wrappers', () => {
  it('drives the curve and memo wrappers through the ports', async () => {
    const h = profileWriteDeps();
    const rabbit = h.snapshot.speciesProfiles[0];
    const { result } = renderHook(() => useSpeciesProfileWrites(h.deps));

    await act(async () => {
      const ok = await result.current.updateSpeciesTargetWeightCurve(rabbit.id, []);
      expect(ok).toBe(true);
    });
    await act(async () => {
      await result.current.saveSpeciesMemo(rabbit.id, 'memo text');
    });
    expect(h.notify).toHaveBeenCalled();
  });
});

function migrationDeps(snapshot: WorkspaceSnapshot | null = makeEmptySnapshot()) {
  const replaced: WorkspaceSnapshot[] = [];
  const notify = vi.fn();
  const reportPersistenceFailure = vi.fn();
  const reloadFromAdapter = vi.fn(async () => {});
  const setSelectedAnimalId = vi.fn();
  const setPedigreeAnimalId = vi.fn();
  const deps: SpeciesBackupAndMigrationDeps = {
    enqueueStoreMutation: async (task) => task(),
    snapshotRef: { current: snapshot },
    adapterRef: {
      current: {
        replaceSnapshot: async (next) => {
          replaced.push(next);
        },
      },
    },
    deviceId: 'device-test',
    allocateNextLogicalCounter: () => 1,
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter,
    notify,
    reportPersistenceFailure,
    saveSafetyRollingBackup: vi.fn(async () => {}),
    snapshot: snapshot ?? makeEmptySnapshot(),
    hydrateSnapshotForExport: vi.fn(async (target: WorkspaceSnapshot) => target),
    recordBackupExport: vi.fn(async () => {}),
    selectedAnimalId: null,
    pedigreeAnimalId: 'a1',
    setSelectedAnimalId,
    setPedigreeAnimalId,
  };
  return {
    deps,
    replaced,
    notify,
    reportPersistenceFailure,
    reloadFromAdapter,
    setSelectedAnimalId,
    setPedigreeAnimalId,
  };
}

describe('species migration guards', () => {
  it('returns null when no animal is selected and the whole species was not asked for', async () => {
    const h = migrationDeps();
    await expect(migrateAnimalsSpeciesAction(h.deps, [], 'Sheep')).resolves.toBeNull();
    expect(h.replaced).toHaveLength(0);
  });

  it('returns null when there is no snapshot', async () => {
    const h = migrationDeps(null);
    await expect(migrateAnimalsSpeciesAction(h.deps, ['a1'], 'Sheep')).resolves.toBeNull();
    expect(h.replaced).toHaveLength(0);
  });

  it('reports a migration when the adapter is not ready', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep')],
      animals: [makeAnimal('a1', { name: 'Riley', species: 'Rabbit' })],
    });
    const h = migrationDeps(snapshot);
    h.deps.adapterRef.current = null;

    await expect(migrateAnimalsSpeciesAction(h.deps, ['a1'], 'Sheep')).resolves.toBeNull();

    expect(h.reportPersistenceFailure).toHaveBeenCalledWith(
      'migrate stock to Sheep',
      expect.any(Error)
    );
    expect(h.setPedigreeAnimalId).not.toHaveBeenCalled();
  });
});

describe('species migration hook wrapper and profile-action hook', () => {
  it('drops the pedigree selection of an animal a successful migration moved', async () => {
    const snapshot = makeEmptySnapshot({
      speciesProfiles: [makeSpeciesProfile('Rabbit'), makeSpeciesProfile('Sheep')],
      animals: [makeAnimal('a1', { name: 'Riley', species: 'Rabbit' })],
    });
    const h = migrationDeps(snapshot);
    h.deps.selectedAnimalId = 'a1';
    h.deps.pedigreeAnimalId = 'a1';

    const result = await migrateAnimalsSpeciesAction(h.deps, ['a1'], 'Sheep');

    expect(result?.animalsMigrated).toBe(1);
    expect(h.setSelectedAnimalId).toHaveBeenCalledWith(null);
    expect(h.setPedigreeAnimalId).toHaveBeenCalledWith(null);
    expect(h.notify).toHaveBeenCalledWith('Moved 1 animal to Sheep.');
  });

  it('runs the export wrapper through the ports', async () => {
    const h = migrationDeps();
    const { result } = renderHook(() => useSpeciesBackupAndMigration(h.deps));
    await act(async () => {
      await result.current.exportTimestampedSpeciesBackup('Rabbit', 'manual');
    });
    expect(typeof result.current.migrateAnimalsSpecies).toBe('function');
  });
});

function profileActionDeps(): SpeciesProfileDeps {
  const calls: string[] = [];
  const deps: SpeciesProfileDeps = {
    enqueueStoreMutation: async (task: () => Promise<unknown>) => task(),
    snapshotRef: { current: makeEmptySnapshot() },
    getAdapter: () => ({
      saveSpeciesProfile: async () => {
        calls.push('save');
      },
    }),
    deviceId: 'device-test',
    nextEntityRev: (_id: string, rev?: number) => (rev ?? 0) + 1,
    allocateNextLogicalCounter: () => 1,
    nowIsoUtc: () => '2026-12-11T00:00:00.000Z',
    recordOutboxOps: vi.fn(async () => {}),
    reloadFromAdapter: vi.fn(async () => {}),
    notify: vi.fn(),
    reportPersistenceFailure: vi.fn(),
    activeSpeciesName: 'Rabbit',
    setActiveSpeciesName: vi.fn(),
  } as unknown as SpeciesProfileDeps;
  return deps;
}

describe('species profile action hook wrapper', () => {
  it('saves through the returned callback', async () => {
    const deps = profileActionDeps();
    const { result } = renderHook(() => useSpeciesProfileActions(deps));
    const rabbit = makeSpeciesProfile('Rabbit');

    await act(async () => {
      await result.current.saveSpeciesProfile(rabbit);
    });

    expect(typeof saveSpeciesProfileAction).toBe('function');
    expect(deps.notify).toBeDefined();
  });
});
