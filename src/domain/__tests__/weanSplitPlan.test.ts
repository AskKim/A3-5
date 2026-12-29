import { describe, expect, it } from 'vitest';
import { dispositionToKitFields, summarizeWeanSplit } from '../weanSplitPlan';

describe('weanSplitPlan (WO-79)', () => {
  it('counts zero rows as all zeros', () => {
    const summary = summarizeWeanSplit([]);
    expect(summary).toMatchObject({
      keep: 0,
      forSale: 0,
      growout: 0,
      total: 0,
      female: 0,
      male: 0,
      unknown: 0,
    });
    expect(summary.byDisposition['for-sale'].total).toBe(0);
  });

  it('totals each disposition and the sex breakdown exactly', () => {
    const summary = summarizeWeanSplit([
      { index: 0, disposition: 'keep', sex: 'Female' },
      { index: 1, disposition: 'keep', sex: 'Male' },
      { index: 2, disposition: 'for-sale', sex: 'Female' },
      { index: 3, disposition: 'for-sale', sex: 'Unknown' },
      { index: 4, disposition: 'growout', sex: 'Male' },
    ]);
    expect([summary.keep, summary.forSale, summary.growout, summary.total]).toEqual([2, 2, 1, 5]);
    expect(summary).toMatchObject({ female: 2, male: 2, unknown: 1 });
    expect(summary.byDisposition.keep).toEqual({ total: 2, female: 1, male: 1, unknown: 0 });
    expect(summary.byDisposition['for-sale']).toEqual({ total: 2, female: 1, male: 0, unknown: 1 });
    expect(summary.byDisposition.growout).toEqual({ total: 1, female: 0, male: 1, unknown: 0 });
  });

  it('treats a missing disposition as keep and ignores blank rows', () => {
    const summary = summarizeWeanSplit([null, undefined, { index: 0, sex: 'Female' }]);
    expect(summary.keep).toBe(1);
    expect(summary.total).toBe(1);
  });

  it('counts duplicate rows for the same kit index once', () => {
    const summary = summarizeWeanSplit([
      { index: 0, disposition: 'keep', sex: 'Female' },
      { index: 0, disposition: 'for-sale', sex: 'Female' },
      { index: 1, disposition: 'growout', sex: 'Male' },
    ]);
    expect([summary.keep, summary.forSale, summary.growout, summary.total]).toEqual([1, 0, 1, 2]);
  });

  it('maps dispositions onto existing kit fields', () => {
    expect(dispositionToKitFields('keep')).toEqual({ forSale: false });
    expect(dispositionToKitFields('for-sale')).toEqual({ forSale: true });
    expect(dispositionToKitFields('growout')).toEqual({ forSale: false, note: 'Growout' });
    expect(dispositionToKitFields(undefined)).toEqual({});
  });
});
