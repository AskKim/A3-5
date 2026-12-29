/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Compares an animal's latest weight with a breed's optional minimum and
 * maximum weight bounds, and saves the keeper's own bounds for each breed on this device.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure @domain helper (WO-74), zero DOM/React imports.
 * - `evaluateWeightAgainstBounds` is pure and returns `deltaGrams` as weight minus the crossed
 *   bound (negative under min, positive over max, 0 in range / no bounds / no weight).
 * - No breed standards are seeded here: `arbaBreeds.ts` holds no weight numbers, so every bound is
 *   a keeper-entered override. Nothing is guessed.
 * - localStorage access is wrapped in try/catch so a blocked or corrupt store never throws.
 */

export type WeightRangeStatus = 'in-range' | 'under' | 'over' | 'no-bounds' | 'no-weight';

export interface WeightBoundsInput {
  weightGrams: number;
  minGrams?: number | null;
  maxGrams?: number | null;
}

export interface WeightRangeResult {
  status: WeightRangeStatus;
  deltaGrams: number;
}

export interface BreedWeightRange {
  minGrams?: number;
  maxGrams?: number;
}

interface WeightRangeStorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export const BREED_WEIGHT_RANGE_STORAGE_KEY = 'pedigree.breedWeightRange.v1';

function validGrams(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null;
}

/**
 * Compares a weight against optional bounds. Exact min and max count as in range. Bounds that are
 * missing, not positive, or inverted (min above max) count as no bounds.
 */
export function evaluateWeightAgainstBounds({
  weightGrams,
  minGrams,
  maxGrams,
}: WeightBoundsInput): WeightRangeResult {
  const weight = validGrams(weightGrams);
  if (weight === null) return { status: 'no-weight', deltaGrams: 0 };
  const min = validGrams(minGrams);
  const max = validGrams(maxGrams);
  if (min === null && max === null) return { status: 'no-bounds', deltaGrams: 0 };
  if (min !== null && max !== null && min > max) return { status: 'no-bounds', deltaGrams: 0 };
  if (min !== null && weight < min) return { status: 'under', deltaGrams: weight - min };
  if (max !== null && weight > max) return { status: 'over', deltaGrams: weight - max };
  return { status: 'in-range', deltaGrams: 0 };
}

function getDefaultStorage(): WeightRangeStorageLike | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return null;
    return globalThis.localStorage ?? null;
  } catch {
    // Storage probe failed: no saved bounds are available, so no bounds apply.
    return null;
  }
}

function breedRangeKey(breed: string): string {
  return breed.trim().toLowerCase();
}

function readAllRanges(storage: WeightRangeStorageLike | null): Record<string, BreedWeightRange> {
  if (!storage) return {};
  try {
    const raw = storage.getItem(BREED_WEIGHT_RANGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, BreedWeightRange> = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!key || !value || typeof value !== 'object' || Array.isArray(value)) continue;
      const entry = value as Record<string, unknown>;
      const min = validGrams(entry.minGrams);
      const max = validGrams(entry.maxGrams);
      if (min === null && max === null) continue;
      if (min !== null && max !== null && min > max) continue;
      out[key] = {
        ...(min !== null ? { minGrams: min } : {}),
        ...(max !== null ? { maxGrams: max } : {}),
      };
    }
    return out;
  } catch {
    // Corrupt or blocked read: saved bounds are ignored, never thrown.
    return {};
  }
}

function writeAllRanges(
  ranges: Record<string, BreedWeightRange>,
  storage: WeightRangeStorageLike | null
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(BREED_WEIGHT_RANGE_STORAGE_KEY, JSON.stringify(ranges));
    return true;
  } catch {
    // Storage is blocked or full: caller treats false as not saved.
    return false;
  }
}

/** Loads the saved bounds for one breed, or `null` when none are saved. */
export function loadBreedWeightRange(
  breed: string | null | undefined,
  storage?: WeightRangeStorageLike | null
): BreedWeightRange | null {
  const key = breedRangeKey(breed ?? '');
  if (!key) return null;
  const target = storage === undefined ? getDefaultStorage() : storage;
  return readAllRanges(target)[key] ?? null;
}

/**
 * Saves the keeper's bounds for one breed. Empty bounds remove the saved entry. Returns `false`
 * when the breed is blank, the bounds are invalid (inverted), or storage cannot be written.
 */
export function saveBreedWeightRange(
  breed: string | null | undefined,
  bounds: { minGrams?: number | null; maxGrams?: number | null },
  storage?: WeightRangeStorageLike | null
): boolean {
  const key = breedRangeKey(breed ?? '');
  if (!key) return false;
  const min = validGrams(bounds.minGrams);
  const max = validGrams(bounds.maxGrams);
  if (min !== null && max !== null && min > max) return false;
  const target = storage === undefined ? getDefaultStorage() : storage;
  const ranges = readAllRanges(target);
  if (min === null && max === null) {
    delete ranges[key];
  } else {
    ranges[key] = {
      ...(min !== null ? { minGrams: min } : {}),
      ...(max !== null ? { maxGrams: max } : {}),
    };
  }
  return writeAllRanges(ranges, target);
}

/** Removes the saved bounds for one breed. */
export function clearBreedWeightRange(
  breed: string | null | undefined,
  storage?: WeightRangeStorageLike | null
): boolean {
  return saveBreedWeightRange(breed, {}, storage);
}
