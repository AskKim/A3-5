/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Compares an animal's current weight with a target growth curve for its age
 * and says whether it is on track, behind, has no target curve, or has no weight recorded. It
 * never changes the records it reads.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Pure helper for WO-103. Zero React/DOM imports. Takes the animal's birth date and weight, a
 * curve of `{ ageDays, weightGrams }` points, an `asOfDate`, and an optional shortfall percentage
 * threshold (default 0). Curve points are de-duplicated by age (last value wins), sorted, clamped
 * at both ends and linearly interpolated between points. Returns `no-target` for an empty curve,
 * `no-weight` for a missing or invalid weight, and `behind` when the shortfall percent is above
 * the threshold; otherwise `on-track`. Malformed input never throws and is not mutated.
 */

import { diffCalendarDaysIso } from './models';

export type GrowthTargetStatus =
  | 'no-target'
  | 'on-track'
  | 'behind'
  | 'no-weight';

export interface GrowthTargetStatusResult {
  status: GrowthTargetStatus;
  targetGrams: number;
  actualGrams: number;
  shortfallGrams: number;
  shortfallPercent: number;
}

interface GrowthTargetStatusInput {
  animal?: { birthDateIso?: unknown; weightGrams?: unknown } | null;
  targetCurve?: unknown;
  asOfDate?: unknown;
  thresholdPercent?: unknown;
}

/**
 * Returns the animal's status against its target growth curve.
 * Does not mutate the input.
 */
export function growthTargetStatus(input: unknown): GrowthTargetStatusResult {
  const safeInput =
    input && typeof input === 'object' && !Array.isArray(input)
      ? (input as Record<string, unknown>)
      : {};

  const animal =
    safeInput.animal && typeof safeInput.animal === 'object' && !Array.isArray(safeInput.animal)
      ? (safeInput.animal as Record<string, unknown>)
      : null;

  // Filter and de-duplicate curve points by age (never mutate input).
  const byAge = new Map<number, { ageDays: number; weightGrams: number }>();
  const rawCurve = Array.isArray(safeInput.targetCurve) ? safeInput.targetCurve : [];
  for (const entry of rawCurve) {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
    const obj = entry as Record<string, unknown>;
    const age = Number(obj.ageDays);
    const weight = Number(obj.weightGrams);
    if (!Number.isFinite(age) || age < 0) continue;
    if (!Number.isFinite(weight) || weight < 0) continue;
    byAge.set(age, { ageDays: age, weightGrams: weight });
  }
  const points = Array.from(byAge.values()).sort((a, b) => a.ageDays - b.ageDays);

  const actualWeightRaw = animal ? animal.weightGrams : undefined;
  const actualWeightFinite =
    typeof actualWeightRaw === 'number' &&
    Number.isFinite(actualWeightRaw) &&
    actualWeightRaw >= 0
      ? actualWeightRaw
      : null;

  // Missing curve => no-target.
  if (points.length === 0) {
    return {
      status: 'no-target',
      targetGrams: 0,
      actualGrams: actualWeightFinite ?? 0,
      shortfallGrams: 0,
      shortfallPercent: 0,
    };
  }

  const birthIso = typeof animal?.birthDateIso === 'string' ? animal.birthDateIso.trim() : '';
  const asOfIso = typeof safeInput.asOfDate === 'string' ? safeInput.asOfDate.trim() : '';
  const diff = diffCalendarDaysIso(birthIso, asOfIso);
  const ageDays = typeof diff === 'number' && Number.isFinite(diff) ? diff : 0;

  // Interpolate (or clamp to nearest end point).
  let targetGrams: number;
  if (ageDays <= points[0].ageDays) {
    targetGrams = points[0].weightGrams;
  } else if (ageDays >= points[points.length - 1].ageDays) {
    targetGrams = points[points.length - 1].weightGrams;
  } else {
    let i = 0;
    while (i < points.length - 1 && points[i + 1].ageDays <= ageDays) i += 1;
    const p0 = points[i];
    const p1 = points[i + 1];
    const span = p1.ageDays - p0.ageDays;
    if (span === 0) {
      targetGrams = p0.weightGrams;
    } else {
      const t = (ageDays - p0.ageDays) / span;
      targetGrams = p0.weightGrams + t * (p1.weightGrams - p0.weightGrams);
    }
  }

  // Missing or non-finite weight => no-weight.
  if (actualWeightFinite === null) {
    return {
      status: 'no-weight',
      targetGrams,
      actualGrams: 0,
      shortfallGrams: 0,
      shortfallPercent: 0,
    };
  }

  const actualGrams = actualWeightFinite;
  const thresholdRaw = safeInput.thresholdPercent;
  const threshold =
    typeof thresholdRaw === 'number' && Number.isFinite(thresholdRaw) && thresholdRaw >= 0
      ? thresholdRaw
      : 0;

  const shortfallGrams = targetGrams - actualGrams;
  const shortfallPercent = targetGrams > 0 ? (shortfallGrams / targetGrams) * 100 : 0;
  const status: GrowthTargetStatus = shortfallPercent > threshold ? 'behind' : 'on-track';

  return {
    status,
    targetGrams,
    actualGrams,
    shortfallGrams,
    shortfallPercent,
  };
}
