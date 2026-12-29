/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Compares an animal's weight with a breed's optional min/max weight bounds
 * and stores the keeper's own bounds per breed on this device.
 * PART 2 — FOR AI / DEVELOPERS: WO-74 pure @domain helper. No breed standards are seeded (none
 * exist in `arbaBreeds.ts`). `deltaGrams` is weight minus the crossed bound. Storage never throws.
 */

export type WeightRangeStatus = 'in-range' | 'under' | 'over' | 'no-bounds' | 'no-weight';

/** `[minGrams, maxGrams]`; 0 means that bound is not set. */
export type BreedWeightRange = [number, number];

export const BREED_WEIGHT_RANGE_STORAGE_KEY = 'pedigree.bw';

const pos = (v?: number | null): number => (v && v > 0 && v < Infinity ? v : 0);

const res = (status: WeightRangeStatus, deltaGrams = 0) => ({ status, deltaGrams });

/** Exact min and max count as in range; missing, non-positive or inverted bounds mean no bounds. */
export function evaluateWeightAgainstBounds({
  weightGrams,
  minGrams,
  maxGrams,
}: {
  weightGrams: number;
  minGrams?: number | null;
  maxGrams?: number | null;
}): { status: WeightRangeStatus; deltaGrams: number } {
  const w = pos(weightGrams);
  const min = pos(minGrams);
  const max = pos(maxGrams);
  if (!w) return res('no-weight');
  if ((!min && !max) || (min && max && min > max)) return res('no-bounds');
  if (min && w < min) return res('under', w - min);
  if (max && w > max) return res('over', w - max);
  return res('in-range');
}

/**
 * Safe localStorage helper for one breed's bounds. Called with only `breed`, it loads
 * `[minGrams, maxGrams]`. Called with grams, it saves them (0 clears a bound) and returns
 * `true`, or `false` when the bounds are inverted or storage is blocked.
 */
export function breedWeightRange(breed: string): BreedWeightRange;
export function breedWeightRange(
  breed: string,
  minGrams?: number | null,
  maxGrams?: number | null
): boolean;
export function breedWeightRange(
  breed: string,
  minGrams?: number | null,
  maxGrams?: number | null
): boolean | BreedWeightRange {
  try {
    // Bind through a local so the domain layer keeps no direct DOM-global access.
    const ls = localStorage;
    const key = `${BREED_WEIGHT_RANGE_STORAGE_KEY}:${breed}`;
    if (minGrams === undefined) {
      const p = (ls.getItem(key) || '0|0').split('|');
      return [pos(+p[0]), pos(+p[1])];
    }
    const min = pos(minGrams);
    const max = pos(maxGrams);
    if (min && max && min > max) return false;
    ls.setItem(key, `${min}|${max}`);
    return true;
  } catch {
    // Storage blocked: reads look empty and writes report not saved.
    return minGrams === undefined ? [0, 0] : false;
  }
}
