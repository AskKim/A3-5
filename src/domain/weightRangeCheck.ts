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

export interface BreedWeightRange {
  minGrams?: number;
  maxGrams?: number;
}

interface Store {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const BREED_WEIGHT_RANGE_STORAGE_KEY = 'pedigree.breedWeightRange.v1';

const pos = (v: unknown): number => (typeof v === 'number' && isFinite(v) && v > 0 ? v : 0);

const keyOf = (breed: string | null | undefined): string => {
  const b = (breed || '').trim().toLowerCase();
  return b ? `${BREED_WEIGHT_RANGE_STORAGE_KEY}:${b}` : '';
};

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
  if (!w) return { status: 'no-weight', deltaGrams: 0 };
  const min = pos(minGrams);
  const max = pos(maxGrams);
  if ((!min && !max) || (min && max && min > max)) return { status: 'no-bounds', deltaGrams: 0 };
  if (min && w < min) return { status: 'under', deltaGrams: w - min };
  if (max && w > max) return { status: 'over', deltaGrams: w - max };
  return { status: 'in-range', deltaGrams: 0 };
}

function store(): Store | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    // Storage probe failed: no saved bounds are available.
    return null;
  }
}

/** Loads the saved bounds for one breed, or `null` when none are saved. */
export function loadBreedWeightRange(
  breed: string | null | undefined,
  storage: Store | null | undefined = store()
): BreedWeightRange | null {
  const key = keyOf(breed);
  if (!key || !storage) return null;
  try {
    const p = (storage.getItem(key) || '').split('|').map(Number);
    const min = pos(p[0]);
    const max = pos(p[1]);
    if (!min && !max) return null;
    return { ...(min ? { minGrams: min } : {}), ...(max ? { maxGrams: max } : {}) };
  } catch {
    // Blocked read: saved bounds are ignored, never thrown.
    return null;
  }
}

/** Saves one breed's bounds; empty bounds clear the entry. Returns `false` if not saved. */
export function saveBreedWeightRange(
  breed: string | null | undefined,
  bounds: { minGrams?: number | null; maxGrams?: number | null },
  storage: Store | null | undefined = store()
): boolean {
  const key = keyOf(breed);
  const min = pos(bounds.minGrams);
  const max = pos(bounds.maxGrams);
  if (!key || !storage || (min && max && min > max)) return false;
  try {
    storage.setItem(key, `${min || ''}|${max || ''}`);
    return true;
  } catch {
    // Storage is blocked or full: caller treats false as not saved.
    return false;
  }
}
