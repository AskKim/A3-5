/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BREED_WEIGHT_RANGE_STORAGE_KEY,
  breedWeightRange,
  evaluateWeightAgainstBounds,
} from './weightRangeCheck';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    removeItem: (key: string) => {
      data.delete(key);
    },
    clear: () => data.clear(),
    key: (index: number) => Array.from(data.keys())[index] ?? null,
    get length() {
      return data.size;
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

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

describe('breedWeightRange storage helper (WO-74)', () => {
  it('saves, loads, and clears per-breed overrides', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(breedWeightRange('Holland Lop', 3000, 4000)).toBe(true);
    expect(breedWeightRange('Holland Lop')).toEqual([3000, 4000]);
    expect(breedWeightRange('Rex')).toEqual([0, 0]);
    expect(breedWeightRange('Holland Lop', 0, 0)).toBe(true);
    expect(breedWeightRange('Holland Lop')).toEqual([0, 0]);
  });

  it('keeps separate bounds per breed', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    breedWeightRange('Rex', 3000, 0);
    breedWeightRange('Satin', 0, 5000);
    expect(breedWeightRange('Rex')).toEqual([3000, 0]);
    expect(breedWeightRange('Satin')).toEqual([0, 5000]);
  });

  it('rejects inverted bounds', () => {
    vi.stubGlobal('localStorage', memoryStorage());
    expect(breedWeightRange('Rex', 5000, 4000)).toBe(false);
  });

  it('ignores corrupt storage and survives a throwing store', () => {
    vi.stubGlobal(
      'localStorage',
      memoryStorage({ [`${BREED_WEIGHT_RANGE_STORAGE_KEY}:Rex`]: 'bad|bad' })
    );
    expect(breedWeightRange('Rex')).toEqual([0, 0]);
    vi.stubGlobal('localStorage', {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    });
    expect(breedWeightRange('Rex')).toEqual([0, 0]);
    expect(breedWeightRange('Rex', 1000, 0)).toBe(false);
  });
});
