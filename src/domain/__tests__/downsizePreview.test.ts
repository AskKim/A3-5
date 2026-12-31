import { describe, expect, it } from 'vitest';
import { previewDownsize } from '../downsizePreview';

describe('previewDownsize (WO-102)', () => {
  it('normal flow', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: true, salePrice: 100 },
        { id: 'a2', cageId: 'c2', plannedSaleDownsize: false, salePrice: 50 },
        { id: 'a3', cageId: 'c1', plannedSaleDownsize: true, salePrice: 25 },
      ],
      feedLogs: [
        { dateIso: '2026-01-10', quantity: 30 },
        { dateIso: '2026-01-12', quantity: 10 },
      ],
      asOfDate: '2026-01-15',
    };
    const r = previewDownsize(input);
    expect(r.cagesFreed).toBe(1); // only c1? wait both planned in c1 distinct c1 -> 1? actually c1 only. c? a3 also c1. So 1
    expect(r.feedSavedPerMonth).toBeCloseTo(40 * (2 / 3), 5);
    expect(r.projectedSaleValue).toBe(125);
    expect(r.plannedAnimalIds).toEqual(['a1', 'a3']);
  });

  it('empty arrays', () => {
    const r = previewDownsize({ animals: [], feedLogs: [], asOfDate: '2026-01-15' });
    expect(r.cagesFreed).toBe(0);
    expect(r.feedSavedPerMonth).toBe(0);
    expect(r.projectedSaleValue).toBe(0);
    expect(r.plannedAnimalIds).toEqual([]);
  });

  it('all planned', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: true, salePrice: 10 },
        { id: 'a2', cageId: 'c2', plannedSaleDownsize: true, salePrice: 20 },
      ],
      feedLogs: [{ dateIso: '2026-01-14', quantity: 100 }],
      asOfDate: '2026-01-15',
    };
    const r = previewDownsize(input);
    expect(r.cagesFreed).toBe(2);
    expect(r.feedSavedPerMonth).toBe(100);
    expect(r.projectedSaleValue).toBe(30);
    expect(r.plannedAnimalIds).toEqual(['a1', 'a2']);
  });

  it('none planned', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: false, salePrice: 10 },
      ],
      feedLogs: [{ dateIso: '2026-01-14', quantity: 100 }],
      asOfDate: '2026-01-15',
    };
    const r = previewDownsize(input);
    expect(r.cagesFreed).toBe(0);
    expect(r.feedSavedPerMonth).toBe(0);
    expect(r.projectedSaleValue).toBe(0);
    expect(r.plannedAnimalIds).toEqual([]);
  });

  it('bad sale price', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: true, salePrice: 'nope' },
        { id: 'a2', cageId: 'c2', plannedSaleDownsize: true, salePrice: NaN },
        { id: 'a3', cageId: 'c3', plannedSaleDownsize: true, salePrice: null },
        { id: 'a4', cageId: 'c4', plannedSaleDownsize: true, salePrice: 5 },
      ],
      feedLogs: [],
      asOfDate: '2026-01-15',
    };
    const r = previewDownsize(input);
    expect(r.projectedSaleValue).toBe(5);
  });

  it('null input', () => {
    const r = previewDownsize(null);
    expect(r.cagesFreed).toBe(0);
    expect(r.feedSavedPerMonth).toBe(0);
    expect(r.projectedSaleValue).toBe(0);
    expect(r.plannedAnimalIds).toEqual([]);
  });

  it('bad date', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: true, salePrice: 5 },
      ],
      feedLogs: [{ dateIso: '2026-01-14', quantity: 100 }],
      asOfDate: 'not-a-date',
    };
    const r = previewDownsize(input);
    expect(r.feedSavedPerMonth).toBe(0);
  });

  it('no feed logs', () => {
    const input = {
      animals: [
        { id: 'a1', cageId: 'c1', plannedSaleDownsize: true, salePrice: 5 },
      ],
      feedLogs: [],
      asOfDate: '2026-01-15',
    };
    const r = previewDownsize(input);
    expect(r.feedSavedPerMonth).toBe(0);
  });
});
