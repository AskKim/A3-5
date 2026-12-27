import { beforeEach, describe, expect, it } from 'vitest';
import type { Animal, AnimalPhoto, WorkspaceTask } from '../../domain/models';
import {
  collectionRevKey,
  herdListScrollMemory,
  invalidateSpeciesSelectorCache,
  memoizeByCollectionRev,
  resetSpeciesSelectorCache,
  selectSpeciesAnimals,
  selectSpeciesAnimalReservations,
  selectSpeciesBreedings,
  selectSpeciesCages,
  selectSpeciesCareLogs,
  selectSpeciesClientContacts,
  selectSpeciesFeedAllocations,
  selectSpeciesFeedBatches,
  selectSpeciesJournalEntries,
  selectSpeciesJudgeAssignments,
  selectSpeciesJudgeClubs,
  selectSpeciesJudgeExpenses,
  selectSpeciesLedgerEntries,
  selectSpeciesMileageLogs,
  selectSpeciesPhotoIndex,
  selectSpeciesProcessingLogs,
  selectSpeciesShows,
  selectSpeciesTasks,
  selectSpeciesWaitlistEntries,
  selectSpeciesWoolHarvests,
  selectSpeciesYouthProjectBooks,
} from '../workspaceStore/speciesSelectors';

const animal = (id: string, name: string, rev: number, species = 'Sheep', updatedAt = ''): Animal =>
  ({ id, name, species, _rev: rev, updatedAt, status: 'Active' }) as Animal;

describe('collectionRevKey', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('is stable for the same rows and changes when a revision moves', () => {
    const rows = [animal('a', 'Ada', 1), animal('b', 'Bess', 2)];
    expect(collectionRevKey(rows)).toBe(collectionRevKey([...rows]));
    expect(collectionRevKey(rows)).not.toBe(collectionRevKey([animal('a', 'Ada', 2), rows[1]]));
  });

  it('treats an absent collection as empty', () => {
    expect(collectionRevKey(undefined)).toBe(collectionRevKey([]));
  });

  it('changes when a row is edited in place without moving its _rev (SQLite rows carry none)', () => {
    const stored = [animal('a', 'Ada', 0, 'Sheep', '2026-12-01T00:00:00.000Z')];
    const renamed = [animal('a', 'Ada Renamed', 0, 'Sheep', '2026-12-02T00:00:00.000Z')];
    expect(collectionRevKey(stored)).not.toBe(collectionRevKey(renamed));
  });
});

describe('dataset replacement', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('cannot tell two datasets apart from ids and revisions alone', () => {
    const first = selectSpeciesAnimals([animal('a', 'Ada', 1)], 'Sheep');
    // A restored backup can hold the same id at the same revision with a different name; without
    // an invalidation this signature match is exactly the stale-row hazard.
    const sameSignature = selectSpeciesAnimals([animal('a', 'Zed', 1)], 'Sheep');
    expect(sameSignature).toBe(first);
    expect(sameSignature[0].name).toBe('Ada');
  });

  it('serves the replacement after a restore or import invalidates the cache', () => {
    const before = selectSpeciesAnimals([animal('a', 'Ada', 1)], 'Sheep');
    invalidateSpeciesSelectorCache();
    const after = selectSpeciesAnimals([animal('a', 'Zed', 1)], 'Sheep');
    expect(after).not.toBe(before);
    expect(after[0].name).toBe('Zed');
  });

  it('clears the saved herd list scroll position with the replaced dataset', () => {
    herdListScrollMemory.top = 240;
    invalidateSpeciesSelectorCache();
    expect(herdListScrollMemory.top).toBe(0);
  });

  it('shows a rename that only moved updatedAt, not _rev', () => {
    const before = selectSpeciesAnimals(
      [animal('a', 'Ada', 0, 'Sheep', '2026-12-01T00:00:00.000Z')],
      'Sheep'
    );
    const after = selectSpeciesAnimals(
      [animal('a', 'Ada Renamed', 0, 'Sheep', '2026-12-02T00:00:00.000Z')],
      'Sheep'
    );
    expect(after).not.toBe(before);
    expect(after[0].name).toBe('Ada Renamed');
  });

  it('scopes the memo key to the dataset generation', () => {
    const rows = [animal('a', 'Ada', 1)];
    const before = memoizeByCollectionRev('probe', 'Sheep', rows, () => ({ generation: 1 }));
    invalidateSpeciesSelectorCache();
    const after = memoizeByCollectionRev('probe', 'Sheep', rows, () => ({ generation: 2 }));
    expect(after).not.toBe(before);
    expect(after.generation).toBe(2);
  });
});

describe('selectSpeciesAnimals', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('filters by species and sorts by name', () => {
    const rows = [
      animal('a', 'Zoe', 1),
      animal('b', 'Ada', 1),
      animal('c', 'Bella', 1, 'Goats'),
    ];
    expect(selectSpeciesAnimals(rows, 'Sheep').map((a) => a.name)).toEqual(['Ada', 'Zoe']);
  });

  it('returns the cached array while the rev signature is unchanged', () => {
    const rows = [animal('a', 'Ada', 1)];
    const first = selectSpeciesAnimals(rows, 'Sheep');
    const second = selectSpeciesAnimals([...rows], 'Sheep');
    expect(second).toBe(first);
  });

  it('recomputes when a row revision changes', () => {
    const first = selectSpeciesAnimals([animal('a', 'Ada', 1)], 'Sheep');
    const second = selectSpeciesAnimals([animal('a', 'Zed', 2)], 'Sheep');
    expect(second).not.toBe(first);
    expect(second.map((a) => a.name)).toEqual(['Zed']);
  });

  it('keeps species separate', () => {
    const rows = [animal('a', 'Ada', 1), animal('b', 'Bella', 1, 'Goats')];
    expect(selectSpeciesAnimals(rows, 'Goats').map((a) => a.id)).toEqual(['b']);
  });
});

describe('selectSpeciesTasks', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  const task = (
    id: string,
    opts: { completed?: boolean; priority?: 'High' | 'Normal' | 'Low'; animalId?: string } = {}
  ): WorkspaceTask =>
    ({
      id,
      species: 'Sheep',
      completed: opts.completed ?? false,
      priority: opts.priority ?? 'Normal',
      dueDateIso: '2026-02-01',
      linkedAnimalId: opts.animalId,
    }) as WorkspaceTask;

  it('keeps open tasks for archived and sold animals so the keeper can still close them', () => {
    const inactive = [
      { ...animal('a', 'Ada', 1), status: 'Archived' as const },
      { ...animal('b', 'Bella', 1), status: 'Sold' as const, archived: true },
    ] as Animal[];
    const rows = [
      task('open-archived', { animalId: 'a' }),
      task('open-sold', { animalId: 'b' }),
      task('done', { animalId: 'a', completed: true }),
      task('free'),
    ];
    expect(selectSpeciesTasks(rows, 'Sheep').map((t) => t.id).sort()).toEqual([
      'done',
      'free',
      'open-archived',
      'open-sold',
    ]);
  });

  it('orders incomplete first, then by priority', () => {
    const rows = [
      task('low', { priority: 'Low' }),
      task('high', { priority: 'High' }),
      task('done', { completed: true, priority: 'High' }),
    ];
    expect(selectSpeciesTasks(rows, 'Sheep').map((t) => t.id)).toEqual([
      'high',
      'low',
      'done',
    ]);
  });
});

describe('the rest of the species collections', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  const sheep = 'Sheep';
  const goat = 'Goat';
  const rows = (extra: { id: string } & Record<string, unknown>) => [{ species: sheep, ...extra }];
  const both = (a: Record<string, unknown>, b: Record<string, unknown>) => [
    { species: sheep, ...a },
    { species: goat, ...b },
  ];

  it('filters cages, breedings, care logs and shows to the active species', () => {
    expect(
      selectSpeciesCages(
        both({ id: 'c1', label: 'Pen' }, { id: 'c2', label: 'Yard' }) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['c1']);
    expect(
      selectSpeciesBreedings(
        both(
          { id: 'b1', bredDateIso: '2026-01-01' },
          { id: 'b2', bredDateIso: '2026-02-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['b1']);
    expect(
      selectSpeciesCareLogs(
        [...rows({ id: 'l-old', dateIso: '2026-01-01' }), ...rows({ id: 'l-new', dateIso: '2026-03-01' })] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['l-new', 'l-old']);
    expect(
      selectSpeciesShows(
        [...rows({ id: 's-late', eventDateIso: '2026-09-01' }), ...rows({ id: 's-early', eventDateIso: '2026-03-01' })] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['s-early', 's-late']);
  });

  it('filters the money, feed and work records to the active species', () => {
    expect(
      selectSpeciesFeedBatches(
        both(
          { id: 'f1', purchaseDateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'f2', purchaseDateIso: '2026-02-01', createdAt: '2026-02-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['f1']);
    expect(
      selectSpeciesFeedAllocations(
        both(
          { id: 'a1', dateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'a2', dateIso: '2026-01-02', createdAt: '2026-01-02' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['a1']);
    expect(
      selectSpeciesLedgerEntries(
        both(
          { id: 'e1', dateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'e2', dateIso: '2026-01-02', createdAt: '2026-01-02' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['e1']);
    expect(
      selectSpeciesProcessingLogs(
        both(
          { id: 'p1', harvestDateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'p2', scheduledDateIso: '2026-01-02', createdAt: '2026-01-02' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['p1']);
    expect(
      selectSpeciesYouthProjectBooks(
        both(
          { id: 'y1', projectYear: '2025', startDateIso: '2025-01-01', createdAt: '2025-01-01' },
          { id: 'y2', projectYear: '2026', startDateIso: '2026-01-01', createdAt: '2026-01-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['y1']);
  });

  it('filters the people, money and judge records to the active species', () => {
    expect(
      selectSpeciesClientContacts(
        [
          { species: sheep, id: 'k1', fullName: 'Zed' },
          { species: sheep, id: 'k2', fullName: 'Ada' },
          { species: goat, id: 'k3', fullName: 'Bea' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['k2', 'k1']);
    expect(
      selectSpeciesWaitlistEntries(
        [
          { species: sheep, id: 'w1', priorityRank: 2, createdAt: '2026-01-01' },
          { species: sheep, id: 'w2', priorityRank: 1, createdAt: '2026-01-02' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['w2', 'w1']);
    expect(
      selectSpeciesAnimalReservations(
        both(
          { id: 'r1', reservedDateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'r2', reservedDateIso: '2026-02-01', createdAt: '2026-02-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['r1']);
    expect(
      selectSpeciesWoolHarvests(
        both(
          { id: 'h1', harvestDateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'h2', harvestDateIso: '2026-02-01', createdAt: '2026-02-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['h1']);
    expect(
      selectSpeciesMileageLogs(
        both(
          { id: 'm1', dateIso: '2026-01-01', createdAt: '2026-01-01' },
          { id: 'm2', dateIso: '2026-02-01', createdAt: '2026-02-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['m1']);
  });

  it('breaks a date tie with the creation stamp', () => {
    expect(
      selectSpeciesLedgerEntries(
        [
          { species: sheep, id: 'e-old', dateIso: '2026-01-01', createdAt: '2026-01-01' },
          { species: sheep, id: 'e-new', dateIso: '2026-01-01', createdAt: '2026-02-01' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['e-new', 'e-old']);
    expect(
      selectSpeciesFeedBatches(
        [
          { species: sheep, id: 'f-old', purchaseDateIso: '', createdAt: '2026-01-01' },
          { species: sheep, id: 'f-new', purchaseDateIso: '', createdAt: '2026-02-01' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['f-new', 'f-old']);
    expect(
      selectSpeciesProcessingLogs(
        [
          { species: sheep, id: 'p-old', createdAt: '2026-01-01' },
          { species: sheep, id: 'p-new', createdAt: '2026-02-01' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['p-new', 'p-old']);
  });

  it('puts a pinned entry first on the same day and a newer entry first on a later one', () => {
    const entries = [
      { species: sheep, id: 'j-new', entryDateIso: '2026-03-01', pinned: false, createdAt: '2026-03-01' },
      { species: sheep, id: 'j-pinned', entryDateIso: '2026-03-01', pinned: true, createdAt: '2026-03-01' },
      { species: sheep, id: 'j-older', entryDateIso: '2026-01-01', pinned: true, createdAt: '2026-01-01' },
      { species: goat, id: 'j-goat', entryDateIso: '2026-03-01', pinned: true, createdAt: '2026-03-01' },
    ] as never;

    expect(selectSpeciesJournalEntries(entries, sheep).map((r) => r.id)).toEqual([
      'j-pinned',
      'j-new',
      'j-older',
    ]);
    expect(
      selectSpeciesJudgeClubs(
        [
          { species: sheep, id: 'c-z', clubName: 'Zeta', createdAt: '2026-01-01' },
          { species: sheep, id: 'c-a', clubName: 'Alpha', createdAt: '2026-01-01' },
        ] as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['c-a', 'c-z']);
    expect(
      selectSpeciesJudgeAssignments(
        both(
          { id: 'ja1', showDateIso: '2026-05-01', createdAt: '2026-05-01' },
          { id: 'ja2', showDateIso: '2026-06-01', createdAt: '2026-06-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['ja1']);
    expect(
      selectSpeciesJudgeExpenses(
        both(
          { id: 'je1', dateIso: '2026-05-01', createdAt: '2026-05-01' },
          { id: 'je2', dateIso: '2026-06-01', createdAt: '2026-06-01' }
        ) as never,
        sheep
      ).map((r) => r.id)
    ).toEqual(['je1']);
  });
});

describe('selectSpeciesPhotoIndex', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  const photo = (id: string, animalId: string, primary: boolean, sortOrder: number): AnimalPhoto =>
    ({
      id,
      animalId,
      species: 'Sheep',
      isPrimary: primary,
      sortOrder,
      createdAt: '2026-01-01T00:00:00.000Z',
    }) as AnimalPhoto;

  it('buckets photos per animal and surfaces the primary one', () => {
    const index = selectSpeciesPhotoIndex(
      [photo('p1', 'a', false, 2), photo('p2', 'a', true, 5), photo('p3', 'b', false, 0)],
      'Sheep'
    );
    expect(index.animalPhotos).toHaveLength(3);
    expect(index.photosByAnimalId.get('a')?.map((p) => p.id)).toEqual(['p2', 'p1']);
    expect(index.primaryPhotoByAnimalId.get('a')?.id).toBe('p2');
    expect(index.primaryPhotoByAnimalId.get('b')?.id).toBe('p3');
  });
});
