/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { describe, expect, it } from 'vitest';
import {
  BREED_WEIGHT_RANGE_STORAGE_KEY,
  clearBreedWeightRange,
  evaluateWeightAgainstBounds,
  loadBreedWeightRange,
  saveBreedWeightRange,
} from './weightRangeCheck';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe('evaluateWeightAgainstBounds (WO-74)', () => {
  it('returns in-range on the exact min and max boundaries and inside them', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 4000, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'in-range',
      deltaGrams: 0,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 5000, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'in-range',
      deltaGrams: 0,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 4500, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'in-range',
      deltaGrams: 0,
    });
  });

  it('returns under with a negative delta below min', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 3800, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'under',
      deltaGrams: -200,
    });
  });

  it('returns over with a positive delta above max', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 5250, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'over',
      deltaGrams: 250,
    });
  });

  it('works with only one bound', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 3000, minGrams: 3500 })).toEqual({
      status: 'under',
      deltaGrams: -500,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 6000, maxGrams: 5000 })).toEqual({
      status: 'over',
      deltaGrams: 1000,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 4500, minGrams: 4000 })).toEqual({
      status: 'in-range',
      deltaGrams: 0,
    });
  });

  it('returns no-bounds when no positive bounds exist or bounds are inverted', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 4500 })).toEqual({
      status: 'no-bounds',
      deltaGrams: 0,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 4500, minGrams: 0, maxGrams: null })).toEqual({
      status: 'no-bounds',
      deltaGrams: 0,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: 4500, minGrams: 5000, maxGrams: 4000 })).toEqual({
      status: 'no-bounds',
      deltaGrams: 0,
    });
  });

  it('returns no-weight when the weight is missing or not positive', () => {
    expect(evaluateWeightAgainstBounds({ weightGrams: 0, minGrams: 4000, maxGrams: 5000 })).toEqual({
      status: 'no-weight',
      deltaGrams: 0,
    });
    expect(evaluateWeightAgainstBounds({ weightGrams: Number.NaN, minGrams: 4000 })).toEqual({
      status: 'no-weight',
      deltaGrams: 0,
    });
  });
});

describe('breed weight range storage (WO-74)', () => {
  it('saves, loads case-insensitively, and clears per-breed overrides', () => {
    const storage = memoryStorage();
    expect(saveBreedWeightRange('Holland Lop', { minGrams: 3000, maxGrams: 4000 }, storage)).toBe(true);
    expect(loadBreedWeightRange('holland lop', storage)).toEqual({ minGrams: 3000, maxGrams: 4000 });
    expect(loadBreedWeightRange('Rex', storage)).toBeNull();
    expect(clearBreedWeightRange('Holland Lop', storage)).toBe(true);
    expect(loadBreedWeightRange('Holland Lop', storage)).toBeNull();
  });

  it('keeps separate bounds per breed', () => {
    const storage = memoryStorage();
    saveBreedWeightRange('Rex', { minGrams: 3000 }, storage);
    saveBreedWeightRange('Satin', { maxGrams: 5000 }, storage);
    expect(loadBreedWeightRange('Rex', storage)).toEqual({ minGrams: 3000 });
    expect(loadBreedWeightRange('Satin', storage)).toEqual({ maxGrams: 5000 });
  });

  it('rejects blank breeds and inverted bounds', () => {
    const storage = memoryStorage();
    expect(saveBreedWeightRange('', { minGrams: 1000 }, storage)).toBe(false);
    expect(saveBreedWeightRange('Rex', { minGrams: 5000, maxGrams: 4000 }, storage)).toBe(false);
  });

  it('ignores corrupt storage and survives a throwing store', () => {
    const corrupt = memoryStorage({ [BREED_WEIGHT_RANGE_STORAGE_KEY]: '{not json' });
    expect(loadBreedWeightRange('Rex', corrupt)).toBeNull();
    const throwing = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(loadBreedWeightRange('Rex', throwing)).toBeNull();
    expect(saveBreedWeightRange('Rex', { minGrams: 1000 }, throwing)).toBe(false);
  });
});
