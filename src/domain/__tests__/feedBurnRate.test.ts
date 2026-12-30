import { describe, expect, it } from 'vitest';
import { todayDateIso } from '../models/helpers/dates';
import {
  NOT_ENOUGH_USAGE_DATA_MESSAGE,
  calculateFeedBurnRate,
  costPerAnimalPerDayValue,
  daysOfFeedLeft,
  estimateFeedBurnRate,
  hasEnoughFeedUsageData,
  projectedRunOutDate,
} from '../feedBurnRate';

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
    id: 'a1',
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
    id: 'a2',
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

describe('feedBurnRate', () => {
  it('computes burn rate, days remaining and run-out date for normal flow', () => {
    const r = estimateFeedBurnRate(batches, allocations, '2026-01-03');
    expect(r.dailyBurnRate).toBe(10);
    expect(r.daysRemaining).toBe(5);
    expect(r.runOutDateIso).toBe('2026-01-08');
    expect(r.hasUsageData).toBe(true);
    expect(r.message).toBeNull();
  });

  it('computes cost per animal per day', () => {
    const value = costPerAnimalPerDayValue(batches, allocations, {
      todayIso: '2026-01-03',
      animalCount: 2,
    });
    // 20000 cents / 100 lbs = 200 cents/lb; 10 lbs/day = 2000 cents/day; /2 animals = 1000 cents = $10
    expect(value).toBe(10);
  });

  it('is empty-state safe', () => {
    const r = calculateFeedBurnRate([], [], '2026-01-03');
    expect(r.hasUsageData).toBe(false);
    expect(r.dailyBurnRate).toBe(0);
    expect(r.daysRemaining).toBeNull();
    expect(r.runOutDateIso).toBe('');
    expect(r.emptyStateMessage).toBe(NOT_ENOUGH_USAGE_DATA_MESSAGE);
    expect(r.message).toBe(NOT_ENOUGH_USAGE_DATA_MESSAGE);
  });

  it('handles sparse records without inventing data', () => {
    const r = estimateFeedBurnRate(batches, [allocations[0]], '2026-01-03');
    expect(r.hasUsageData).toBe(true);
    expect(r.dailyBurnRate).toBe(10);
    expect(r.daysRemaining).toBe(5);
  });

  it('handles boundary values', () => {
    const r = estimateFeedBurnRate(
      [{ ...batches[0], remainingQuantity: 0 }],
      allocations,
      '2026-01-03'
    );
    expect(r.daysRemaining).toBe(0);
    expect(r.runOutDateIso).toBe('2026-01-03');
  });

  it('handles invalid inputs', () => {
    const r = estimateFeedBurnRate(null as any, 'bad' as any, 'not-a-date');
    expect(r.hasUsageData).toBe(false);
    expect(r.todayIso).toBe(todayDateIso());
    expect(hasEnoughFeedUsageData(null as any, 'bad' as any)).toBe(false);
    expect(daysOfFeedLeft(null as any, 'bad' as any)).toBeNull();
    expect(projectedRunOutDate(null as any, 'bad' as any)).toBe('');
  });

  it('accepts an input object', () => {
    const r = estimateFeedBurnRate({
      batches,
      allocations,
      todayIso: '2026-01-03',
      animalCount: 1,
    });
    expect(r.dailyBurnRate).toBe(10);
    expect(r.runOutDateIso).toBe('2026-01-08');
  });

  it('uses UTC date math for run-out date', () => {
    const r = estimateFeedBurnRate(batches, allocations, '2026-12-25');
    expect(r.runOutDateIso).toBe('2026-12-30');
  });
});
