import { describe, expect, it } from 'vitest';
import { todayDateIso } from '../models/helpers/dates';
import {
  downsizePreview,
  cagesFreed,
  estimatedFeedSavedPerMonth,
  projectedSaleValue,
  projectedSaleValueCents,
} from '../downsizePreview';
import { makeAnimal, makeCage } from './testFixtures';

describe('downsizePreview (WO-102)', () => {
  const animals = [
    makeAnimal('a1', { cageLocation: 'R-1', askingPriceCents: 10000 }),
    makeAnimal('a2', { cageLocation: 'R-2', askingPriceCents: 5000 }),
    makeAnimal('a3', { cageLocation: 'R-2', askingPriceCents: 2500 }),
  ];
  const cages = [
    makeCage('c1', { label: 'R-1', capacity: 1 }),
    makeCage('c2', { label: 'R-2', capacity: 2 }),
  ];
  const batches = [
    {
      id: 'b1',
      species: 'Rabbit',
      brand: 'Acme',
      productName: 'Pellets',
      lotNumber: 'L1',
      millCode: '',
      manufactureDateIso: '',
      purchaseDateIso: '2026-01-01',
      bagCount: 2,
      bagWeightValue: 50,
      bagWeightUnit: 'lbs',
      totalQuantity: 100,
      remainingQuantity: 50,
      lowStockThreshold: 10,
      totalCostCents: 20000,
      supplierName: '',
      notes: '',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  ];
  const allocations = [
    {
      id: 'al1',
      species: 'Rabbit',
      feedBatchId: 'b1',
      targetType: 'general' as const,
      targetId: '',
      targetLabel: 'General',
      dateIso: '2026-01-02',
      quantity: 10,
      unit: 'lbs',
      notes: '',
      createdAt: '2026-01-02T00:00:00.000Z',
      updatedAt: '2026-01-02T00:00:00.000Z',
    },
    {
      id: 'al2',
      species: 'Rabbit',
      feedBatchId: 'b1',
      targetType: 'general' as const,
      targetId: '',
      targetLabel: 'General',
      dateIso: '2026-01-03',
      quantity: 10,
      unit: 'lbs',
      notes: '',
      createdAt: '2026-01-03T00:00:00.000Z',
      updatedAt: '2026-01-03T00:00:00.000Z',
    },
  ];

  it('computes preview for normal flow', () => {
    const r = downsizePreview({
      animals,
      plannedAnimalIds: ['a1'],
      cages,
      batches,
      allocations,
    });
    // a1 alone in R-1 -> cage freed
    expect(r.cagesFreed).toBe(1);
    // 1 of 3 animals planned -> 1/3 of daily burn (10) * 30
    expect(r.feedSavedPerMonth).toBeCloseTo((10 / 3) * 30, 5);
    expect(r.projectedSaleValue).toBe(100);
    expect(r.projectedSaleValueCents).toBe(10000);
    expect(r.plannedCount).toBe(1);
    expect(r.totalAnimals).toBe(3);
  });

  it('is empty-state safe', () => {
    const r = downsizePreview({ animals: [], cages: [], batches: [], allocations: [] });
    expect(r.cagesFreed).toBe(0);
    expect(r.feedSavedPerMonth).toBe(0);
    expect(r.projectedSaleValue).toBe(0);
    expect(r.projectedSaleValueCents).toBe(0);
    expect(r.totalAnimals).toBe(0);
  });

  it('handles sparse records', () => {
    const r = downsizePreview({
      animals: [animals[0], animals[1]],
      plannedAnimalIds: ['a1'],
      allocations: [allocations[0]],
    });
    expect(r.cagesFreed).toBe(1);
    expect(r.feedSavedPerMonth).toBeGreaterThan(0);
  });

  it('handles boundary values', () => {
    // plan all animals in R-2 -> cage freed
    const r = downsizePreview({
      animals,
      plannedAnimalIds: ['a2', 'a3'],
    });
    expect(r.cagesFreed).toBe(1);
    // all planned in a shared cage? R-2 becomes empty
    const r2 = downsizePreview({
      animals: [makeAnimal('x', { cageLocation: 'R-9', askingPriceCents: 0 })],
      plannedAnimalIds: ['x'],
    });
    expect(r2.cagesFreed).toBe(1);
    expect(r2.projectedSaleValue).toBe(0);
  });

  it('handles invalid inputs', () => {
    const r = downsizePreview(null as any, 'bad' as any, 'not-a-date' as any);
    expect(r.cagesFreed).toBe(0);
    expect(r.feedSavedPerMonth).toBe(0);
    expect(r.projectedSaleValue).toBe(0);
    expect(r.todayIso).toBe(todayDateIso());
    expect(cagesFreed(null as any, 'bad' as any)).toBe(0);
    expect(estimatedFeedSavedPerMonth(null as any, 'bad' as any)).toBe(0);
    expect(projectedSaleValue(null as any, 'bad' as any)).toBe(0);
    expect(projectedSaleValueCents(null as any, 'bad' as any)).toBe(0);
  });

  it('accepts positional arguments', () => {
    const r = downsizePreview(animals, ['a1'], cages, batches, allocations);
    expect(r.cagesFreed).toBe(1);
    expect(r.projectedSaleValue).toBe(100);
  });

  it('marks planned via animal flags', () => {
    const flagged = [
      makeAnimal('f1', { cageLocation: 'R-5', forSale: true, askingPriceCents: 1234 }),
    ];
    const r = downsizePreview({ animals: flagged });
    expect(r.plannedCount).toBe(1);
    expect(r.cagesFreed).toBe(1);
    expect(r.projectedSaleValueCents).toBe(1234);
  });

  it('uses UTC date math (no crash on invalid dates)', () => {
    const r = downsizePreview({ animals, plannedAnimalIds: ['a1'], todayIso: 'not-a-date' });
    expect(r.todayIso).toBe(todayDateIso());
  });
});
