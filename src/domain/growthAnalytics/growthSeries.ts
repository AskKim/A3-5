/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turns weight records into a growth curve and cohort benchmark.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Target-weight interpolation, per-animal growth series and workspace cohort benchmark curve.
 */

import {
  Animal,
  AnimalGrowthPoint,
  AnimalGrowthSeries,
  CareLog,
  CohortBenchmarkPoint,
  isSameSpecies,
  normalizeTargetWeightCurve,
  parseIsoUtcMs,
  TargetWeightPoint,
  todayDateIso,
} from './shared';
import { round1 } from './shared';
import { diffCalendarDaysNonNeg } from './dayMath';

/**
 * Linearly interpolates a target weight curve at a given `ageDays`, or `null` if outside range.
 */
export function interpolateTargetWeightAtAge(
  curve: TargetWeightPoint[],
  ageDays: number
): number | null {
  if (!curve || curve.length === 0 || !Number.isFinite(ageDays)) return null;
  const sorted = normalizeTargetWeightCurve(curve);
  if (sorted.length === 0) return null;
  if (sorted.length === 1) {
    return ageDays === sorted[0].ageDays ? sorted[0].weightGrams : null;
  }
  if (ageDays < sorted[0].ageDays || ageDays > sorted[sorted.length - 1].ageDays) {
    return null;
  }
  for (let i = 0; i < sorted.length; i += 1) {
    if (sorted[i].ageDays === ageDays) return sorted[i].weightGrams;
    if (i < sorted.length - 1 && ageDays > sorted[i].ageDays && ageDays < sorted[i + 1].ageDays) {
      const a = sorted[i];
      const b = sorted[i + 1];
      const t = (ageDays - a.ageDays) / Math.max(1, b.ageDays - a.ageDays);
      return Math.round(a.weightGrams + t * (b.weightGrams - a.weightGrams));
    }
  }
  return null;
}

/**
 * Builds chronological age-in-days growth and Rate of Gain (ADG) points for a single animal.
 */
export function buildAnimalGrowthSeries(params: {
  animal: Animal;
  careLogs: CareLog[];
  targetCurve?: TargetWeightPoint[];
  referenceDateIso?: string;
}): AnimalGrowthSeries {
  const { animal, careLogs, targetCurve = [], referenceDateIso = todayDateIso() } = params;
  const hasBirthDate = Boolean(parseIsoUtcMs(animal.birthDateIso));

  const animalLogs = careLogs
    .filter((l) => l.animalId === animal.id && l.weightGrams > 0)
    .sort((a, b) => (a.dateIso || '').localeCompare(b.dateIso || ''));

  // Deduplicate logs on the exact same dateIso (keep latest entry in array)
  const byDate = new Map<
    string,
    { dateIso: string; weightGrams: number; label: string; source: 'care_log' | 'profile_weight' }
  >();
  for (const l of animalLogs) {
    if (!parseIsoUtcMs(l.dateIso)) continue;
    byDate.set(l.dateIso, {
      dateIso: l.dateIso,
      weightGrams: Math.round(l.weightGrams),
      label: l.title || 'Weight Check',
      source: 'care_log',
    });
  }

  // If animal has a current profile weight > 0 and either no logs or a different weight than the last log,
  // include current profile weight at referenceDateIso (when no log exists on/after it or when 0 logs exist)
  if (animal.weightGrams > 0 && byDate.size === 0 && parseIsoUtcMs(referenceDateIso)) {
    byDate.set(referenceDateIso, {
      dateIso: referenceDateIso,
      weightGrams: Math.round(animal.weightGrams),
      label: 'Current Weight',
      source: 'profile_weight',
    });
  }

  const rawPoints = Array.from(byDate.values()).sort((a, b) =>
    a.dateIso.localeCompare(b.dateIso)
  );

  const points: AnimalGrowthPoint[] = [];
  if (hasBirthDate) {
    for (const p of rawPoints) {
      const ageDays = diffCalendarDaysNonNeg(animal.birthDateIso, p.dateIso);
      if (ageDays === null) continue;
      const prev = points.length > 0 ? points[points.length - 1] : null;
      const segmentSpan = prev ? ageDays - prev.ageDays : 0;
      const segmentAdgGramsPerDay =
        prev && segmentSpan > 0
          ? round1((p.weightGrams - prev.weightGrams) / segmentSpan)
          : null;
      points.push({
        ageDays,
        dateIso: p.dateIso,
        weightGrams: p.weightGrams,
        segmentAdgGramsPerDay,
        label: p.label,
        source: p.source,
      });
    }
  }

  if (points.length === 0) {
    return {
      animal,
      hasBirthDate,
      points: [],
      startAgeDays: null,
      startWeightGrams: null,
      latestAgeDays: null,
      latestWeightGrams: null,
      totalGainGrams: null,
      spanDays: null,
      overallAdgGramsPerDay: null,
      peakAdgGramsPerDay: null,
      targetDeltaGrams: null,
      targetDeltaPct: null,
    };
  }

  const first = points[0];
  const last = points[points.length - 1];
  const spanDays = last.ageDays - first.ageDays;
  const totalGainGrams = points.length >= 2 ? last.weightGrams - first.weightGrams : null;
  const overallAdgGramsPerDay =
    spanDays > 0 && totalGainGrams !== null ? round1(totalGainGrams / spanDays) : null;
  const segmentAdgs = points
    .map((p) => p.segmentAdgGramsPerDay)
    .filter((v): v is number => v !== null);
  const peakAdgGramsPerDay =
    segmentAdgs.length > 0 ? Math.max(...segmentAdgs) : overallAdgGramsPerDay;

  const targetAtLatest = interpolateTargetWeightAtAge(targetCurve, last.ageDays);
  const targetDeltaGrams =
    targetAtLatest !== null ? last.weightGrams - targetAtLatest : null;
  const targetDeltaPct =
    targetAtLatest !== null && targetAtLatest > 0 && targetDeltaGrams !== null
      ? round1((targetDeltaGrams / targetAtLatest) * 100)
      : null;

  return {
    animal,
    hasBirthDate,
    points,
    startAgeDays: first.ageDays,
    startWeightGrams: first.weightGrams,
    latestAgeDays: last.ageDays,
    latestWeightGrams: last.weightGrams,
    totalGainGrams,
    spanDays: spanDays > 0 ? spanDays : null,
    overallAdgGramsPerDay,
    peakAdgGramsPerDay,
    targetDeltaGrams,
    targetDeltaPct,
  };
}

/**
 * Computes a native Cohort Benchmark curve by grouping actual weighed species observations
 * into 7-day age buckets (zero invented weights).
 */
export function buildWorkspaceCohortBenchmarkCurve(params: {
  animals: Animal[];
  careLogs: CareLog[];
  speciesName: string;
  bucketSizeDays?: number;
  maxAgeDays?: number;
  referenceDateIso?: string;
}): CohortBenchmarkPoint[] {
  const {
    animals,
    careLogs,
    speciesName,
    bucketSizeDays = 7,
    maxAgeDays = 365,
    referenceDateIso = todayDateIso(),
  } = params;
  const spAnimals = animals.filter((a) => isSameSpecies(a.species, speciesName));
  const buckets = new Map<number, number[]>();

  for (const a of spAnimals) {
    const series = buildAnimalGrowthSeries({ animal: a, careLogs, referenceDateIso });
    if (!series.hasBirthDate) continue;
    for (const pt of series.points) {
      if (pt.ageDays < 0 || pt.ageDays > maxAgeDays) continue;
      const bucketAge = Math.round(pt.ageDays / bucketSizeDays) * bucketSizeDays;
      const arr = buckets.get(bucketAge) || [];
      arr.push(pt.weightGrams);
      buckets.set(bucketAge, arr);
    }
  }

  return Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([ageDays, weights]) => ({
      ageDays,
      meanWeightGrams: Math.round(weights.reduce((s, w) => s + w, 0) / weights.length),
      minWeightGrams: Math.min(...weights),
      maxWeightGrams: Math.max(...weights),
      sampleCount: weights.length,
    }));
}

