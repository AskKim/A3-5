import { beforeEach, describe, expect, it } from 'vitest';
import type {
  AnimalPhoto,
  AnimalReservation,
  FeedAllocation,
  JudgeAssignment,
  JudgeClubContact,
  JudgeExpense,
  MileageLog,
  WaitlistEntry,
  WoolHarvest,
  YouthProjectBook,
} from '../../domain/models';
import {
  memoizeByCollectionRev,
  resetSpeciesSelectorCache,
  selectSpeciesAnimalReservations,
  selectSpeciesCages,
  selectSpeciesFeedAllocations,
  selectSpeciesJudgeAssignments,
  selectSpeciesJudgeClubs,
  selectSpeciesJudgeExpenses,
  selectSpeciesMileageLogs,
  selectSpeciesPhotoIndex,
  selectSpeciesWaitlistEntries,
  selectSpeciesWoolHarvests,
  selectSpeciesYouthProjectBooks,
} from '../workspaceStore/speciesSelectors';

const sheep = 'Sheep';

describe('species selector cache eviction and ordering paths', () => {
  beforeEach(() => resetSpeciesSelectorCache());

  it('evicts the oldest memo entry after the cache is full and handles absent rows', () => {
    for (let i = 0; i < 64; i += 1) {
      expect(memoizeByCollectionRev('evict', `species-${i}`, [], () => i)).toBe(i);
    }

    expect(memoizeByCollectionRev('evict', 'species-65', [], () => 65)).toBe(65);
    expect(memoizeByCollectionRev('evict', 'species-0', [], () => 'recomputed')).toBe(
      'recomputed'
    );
    expect(memoizeByCollectionRev('evict', 'species-65', [], () => -1)).toBe(65);
    expect(selectSpeciesCages(undefined, sheep)).toEqual([]);
  });

  it('orders feed allocations with missing dates and creation ties', () => {
    const rows = [
      { species: sheep, id: 'dated-new', dateIso: '2026-01-02', createdAt: '2026-01-02' },
      { species: sheep, id: 'dated-old', dateIso: '2026-01-01', createdAt: '2026-01-02' },
      { species: sheep, id: 'dated-tie-old', dateIso: '2026-01-01', createdAt: '2025-01-01' },
      { species: sheep, id: 'missing-new', createdAt: '2026-03-01' },
      { species: sheep, id: 'missing-old', createdAt: '2026-01-15' },
      { species: 'Goat', id: 'other', dateIso: '2027-01-01', createdAt: '2027-01-01' },
    ] as unknown as FeedAllocation[];

    expect(selectSpeciesFeedAllocations(rows, sheep).map((row) => row.id)).toEqual([
      'dated-new',
      'dated-old',
      'dated-tie-old',
      'missing-new',
      'missing-old',
    ]);
  });

  it('orders youth project books by year, start date and creation stamp', () => {
    const rows = [
      { species: sheep, id: 'y1', projectYear: '2026', startDateIso: '2026-02-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'y2', projectYear: '2026', startDateIso: '2026-01-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'y3', projectYear: '2026', startDateIso: '2026-01-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'y4', projectYear: '2025', startDateIso: '2025-01-01', createdAt: '2025-01-01' },
      { species: sheep, id: 'y5', createdAt: '2024-01-01' },
      { species: sheep, id: 'y6', createdAt: '2023-01-01' },
      { species: 'Goat', id: 'y7', projectYear: '2027', startDateIso: '2027-01-01', createdAt: '2027-01-01' },
    ] as unknown as YouthProjectBook[];

    expect(selectSpeciesYouthProjectBooks(rows, sheep).map((row) => row.id)).toEqual([
      'y1',
      'y3',
      'y2',
      'y4',
      'y5',
      'y6',
    ]);
  });

  it('orders reservations and wool harvests with missing dates and ties', () => {
    const reservations = [
      { species: sheep, id: 'r-new', reservedDateIso: '2026-02-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'r-old', reservedDateIso: '2026-01-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'r-missing-new', createdAt: '2026-03-01' },
      { species: sheep, id: 'r-missing-old', createdAt: '2026-01-15' },
      { species: sheep, id: 'r-tie-new', reservedDateIso: '2026-01-01', createdAt: '2026-02-01' },
    ] as unknown as AnimalReservation[];
    expect(selectSpeciesAnimalReservations(reservations, sheep).map((row) => row.id)).toEqual([
      'r-new',
      'r-tie-new',
      'r-old',
      'r-missing-new',
      'r-missing-old',
    ]);

    const harvests = [
      { species: sheep, id: 'h-new', harvestDateIso: '2026-02-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'h-old', harvestDateIso: '2026-01-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'h-tie-new', harvestDateIso: '2026-01-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'h-missing-new', createdAt: '2026-03-01' },
      { species: sheep, id: 'h-missing-old', createdAt: '2026-01-15' },
    ] as unknown as WoolHarvest[];
    expect(selectSpeciesWoolHarvests(harvests, sheep).map((row) => row.id)).toEqual([
      'h-new',
      'h-tie-new',
      'h-old',
      'h-missing-new',
      'h-missing-old',
    ]);
  });

  it('orders mileage logs and judge expenses with the date callback invoked', () => {
    const mileage = [
      { species: sheep, id: 'm-new', dateIso: '2026-02-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'm-old', dateIso: '2026-01-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'm-missing', createdAt: '2026-03-01' },
      { species: 'Goat', id: 'm-other', dateIso: '2026-04-01', createdAt: '2026-04-01' },
    ] as unknown as MileageLog[];
    expect(selectSpeciesMileageLogs(mileage, sheep).map((row) => row.id)).toEqual([
      'm-new',
      'm-old',
      'm-missing',
    ]);

    const expenses = [
      { species: sheep, id: 'e-new', dateIso: '2026-02-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'e-old', dateIso: '2026-01-01', createdAt: '2026-01-01' },
      { species: sheep, id: 'e-tie-new', dateIso: '2026-01-01', createdAt: '2026-02-01' },
      { species: sheep, id: 'e-missing', createdAt: '2026-03-01' },
    ] as unknown as JudgeExpense[];
    expect(selectSpeciesJudgeExpenses(expenses, sheep).map((row) => row.id)).toEqual([
      'e-new',
      'e-tie-new',
      'e-old',
      'e-missing',
    ]);
  });

  it('orders judge assignments and breaks same-club-name and same-priority ties', () => {
    const assignments = [
      { species: sheep, id: 'ja-late', showDateIso: '2026-06-01', createdAt: '2026-06-01' },
      { species: sheep, id: 'ja-early', showDateIso: '2026-05-01', createdAt: '2026-05-01' },
      { species: sheep, id: 'ja-tie-new', showDateIso: '2026-05-01', createdAt: '2026-07-01' },
      { species: sheep, id: 'ja-missing', createdAt: '2026-08-01' },
    ] as unknown as JudgeAssignment[];
    expect(selectSpeciesJudgeAssignments(assignments, sheep).map((row) => row.id)).toEqual([
      'ja-missing',
      'ja-tie-new',
      'ja-early',
      'ja-late',
    ]);

    const clubs = [
      { species: sheep, id: 'club-old', clubName: 'Alpha', createdAt: '2026-01-01' },
      { species: sheep, id: 'club-new', clubName: 'Alpha', createdAt: '2026-02-01' },
      { species: sheep, id: 'club-z', clubName: 'Zeta', createdAt: '2026-03-01' },
    ] as unknown as JudgeClubContact[];
    expect(selectSpeciesJudgeClubs(clubs, sheep).map((row) => row.id)).toEqual([
      'club-new',
      'club-old',
      'club-z',
    ]);

    const waitlist = [
      { species: sheep, id: 'w-old', priorityRank: 1, createdAt: '2026-01-01' },
      { species: sheep, id: 'w-new', priorityRank: 1, createdAt: '2026-02-01' },
      { species: sheep, id: 'w-low', priorityRank: 2, createdAt: '2026-03-01' },
    ] as unknown as WaitlistEntry[];
    expect(selectSpeciesWaitlistEntries(waitlist, sheep).map((row) => row.id)).toEqual([
      'w-new',
      'w-old',
      'w-low',
    ]);
  });

  it('sorts photos by primary, order and creation date', () => {
    const photo = (
      id: string,
      animalId: string,
      primary: boolean,
      sortOrder: number,
      createdAt: string
    ): AnimalPhoto =>
      ({
        id,
        animalId,
        species: sheep,
        isPrimary: primary,
        sortOrder,
        createdAt,
      }) as unknown as AnimalPhoto;

    const index = selectSpeciesPhotoIndex(
      [
        photo('f-order-2', 'a', false, 2, '2026-01-01'),
        photo('f-order-1', 'a', false, 1, '2026-01-02'),
        photo('f-created-old', 'a', false, 1, '2026-01-01'),
        photo('t-sort-5', 'a', true, 5, '2026-01-01'),
        photo('t-sort-3', 'a', true, 3, '2026-01-01'),
        photo('t-created-new', 'b', true, 0, '2026-02-01'),
        photo('t-created-old', 'b', true, 0, '2026-01-01'),
      ],
      sheep
    );

    expect(index.photosByAnimalId.get('a')?.map((p) => p.id)).toEqual([
      't-sort-3',
      't-sort-5',
      'f-created-old',
      'f-order-1',
      'f-order-2',
    ]);
    expect(index.photosByAnimalId.get('b')?.map((p) => p.id)).toEqual([
      't-created-old',
      't-created-new',
    ]);
  });
});
