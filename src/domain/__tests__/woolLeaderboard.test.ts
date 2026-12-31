import { describe, expect, it } from 'vitest';
import {
  buildWoolLeaderboard,
  computeShearDueBadge,
  summarizeWoolLeaderboard,
} from '@askkim/wool/woolLeaderboard';
import { WoolHarvest } from '../models';

function makeHarvest(overrides: Partial<WoolHarvest> = {}): WoolHarvest {
  return {
    id: overrides.id ?? 'wh-1',
    species: overrides.species ?? 'Rabbit',
    animalId: overrides.animalId ?? 'a1',
    harvestDateIso: overrides.harvestDateIso ?? '2026-06-01',
    shearingIntervalDays: overrides.shearingIntervalDays,
    primeWeightGrams: overrides.primeWeightGrams ?? 260,
    gradeWeightGrams: overrides.gradeWeightGrams ?? 90,
    harvestMethod: overrides.harvestMethod ?? 'Shear',
    stapleLengthMm: overrides.stapleLengthMm ?? 75,
    iagarbScore: overrides.iagarbScore,
    witnessedBy: overrides.witnessedBy,
    notes: overrides.notes ?? '',
    createdAt: overrides.createdAt ?? '2026-06-01T10:00:00.000Z',
    updatedAt: overrides.updatedAt ?? '2026-06-01T10:00:00.000Z',
  };
}

describe('woolLeaderboard — herd-wide fiber yield ranking', () => {
  it('returns empty array for empty/null/invalid input', () => {
    expect(buildWoolLeaderboard([])).toEqual([]);
    expect(buildWoolLeaderboard(null as any)).toEqual([]);
    expect(buildWoolLeaderboard(undefined as any)).toEqual([]);
    expect(buildWoolLeaderboard('nope' as any)).toEqual([]);
  });

  it('ranks animals by 90-day rate and exposes prime-to-grade ratio + IAGARB', () => {
    const harvests: WoolHarvest[] = [
      makeHarvest({ id: 'h1', animalId: 'a1', harvestDateIso: '2026-01-01', shearingIntervalDays: 90, primeWeightGrams: 250, gradeWeightGrams: 90 }),
      makeHarvest({ id: 'h2', animalId: 'a2', harvestDateIso: '2026-01-01', shearingIntervalDays: 60, primeWeightGrams: 200, gradeWeightGrams: 60 }),
    ];
    const entries = buildWoolLeaderboard(harvests, { animalNames: { a1: 'Bella', a2: 'Coco' } });
    expect(entries).toHaveLength(2);
    // a2: 260g/60d -> 390g/90d ; a1: 340g/90d -> 340. So a2 first
    expect(entries[0].animalId).toBe('a2');
    expect(entries[0].rank).toBe(1);
    expect(entries[1].rank).toBe(2);
    expect(entries[0].animalName).toBe('Coco');
    expect(entries[0].primeToGradeRatio).toBeCloseTo(200 / 60, 2);
    expect(entries[1].primeToGradeRatio).toBeCloseTo(250 / 90, 2);
    expect(entries[0].latest90DayRateGrams).toBe(390);
  });

  it('handles sparse records (single harvest, missing interval)', () => {
    const harvests: WoolHarvest[] = [
      makeHarvest({ id: 'h1', animalId: 'a1', shearingIntervalDays: undefined, primeWeightGrams: 100, gradeWeightGrams: 50 }),
    ];
    const entries = buildWoolLeaderboard(harvests);
    expect(entries).toHaveLength(1);
    expect(entries[0].harvestCount).toBe(1);
    expect(entries[0].latest90DayRateGrams).toBeNull();
    expect(entries[0].average90DayRateGrams).toBeNull();
  });

  it('summarizeWoolLeaderboard returns totals and top animal', () => {
    const harvests: WoolHarvest[] = [
      makeHarvest({ id: 'h1', animalId: 'a1' }),
    ];
    const res = summarizeWoolLeaderboard(harvests);
    expect(res.totalAnimals).toBe(1);
    expect(res.totalHarvests).toBe(1);
    expect(res.topAnimalId).toBe('a1');
    expect(res.entries).toHaveLength(1);
  });

  it('no division by zero on zero grade (ratio null)', () => {
    const harvests: WoolHarvest[] = [
      makeHarvest({ id: 'h1', animalId: 'a1', primeWeightGrams: 100, gradeWeightGrams: 0 }),
    ];
    const entries = buildWoolLeaderboard(harvests);
    expect(entries[0].primeToGradeRatio).toBeNull();
    expect(entries[0].primePercent).toBe(100);
  });
});

describe('woolLeaderboard — shear-due countdown badge', () => {
  it('computes due-soon badge', () => {
    const badge = computeShearDueBadge('2026-06-01', 90, '2026-08-20');
    // due date 2026-08-30; today 2026-08-20 => 10 days -> due soon
    expect(badge.status).toBe('dueSoon');
    expect(badge.isDueSoon).toBe(true);
    expect(badge.daysUntilDue).toBe(10);
    expect(badge.dueDateIso).toBe('2026-08-30');
  });

  it('marks overdue', () => {
    const badge = computeShearDueBadge('2026-06-01', 90, '2026-09-10');
    expect(badge.status).toBe('overdue');
    expect(badge.isOverdue).toBe(true);
    expect(badge.daysUntilDue).toBeLessThan(0);
  });

  it('on track when far out', () => {
    const badge = computeShearDueBadge('2026-06-01', 90, '2026-06-10');
    expect(badge.status).toBe('onTrack');
  });

  it('handles invalid inputs safely', () => {
    const b1 = computeShearDueBadge(null, 90, '2026-06-10');
    expect(b1.status).toBe('unknown');
    const b2 = computeShearDueBadge('2026-06-01', 0, '2026-06-10');
    expect(b2.status).toBe('unknown');
    const b3 = computeShearDueBadge('not-a-date', 90, '2026-06-10');
    expect(b3.status).toBe('unknown');
    const b4 = computeShearDueBadge('2026-06-01', 90, 'bad-today');
    // today falls back to real today; should not crash
    expect(['overdue', 'dueSoon', 'onTrack', 'unknown']).toContain(b4.status);
  });

  it('no division by zero / default interval fallback', () => {
    const badge = computeShearDueBadge('2026-06-01', null, '2026-06-10', 14, 90);
    expect(badge.status).not.toBe('unknown');
    expect(badge.intervalDays).toBe(90);
  });
});
