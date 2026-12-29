/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Shared types and number helpers for growth analytics.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-exports models, palette and weight units plus `round1` and growth chart interfaces.
 */

import { Animal, TargetWeightPoint } from '../models';

export * from '../models';
export * from '../themePalette';
export { ouncesFromGrams, poundsFromGrams } from '@engine/primitives/weightUnits';

export function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export interface SeasonBucket {
  seasonKey: string;
  seasonName: 'Winter' | 'Spring' | 'Summer' | 'Fall';
  year: number;
  sortOrder: number;
}

export interface AnimalGrowthPoint {
  ageDays: number;
  dateIso: string;
  weightGrams: number;
  segmentAdgGramsPerDay: number | null;
  label: string;
  source: 'care_log' | 'profile_weight';
}

export interface AnimalGrowthSeries {
  animal: Animal;
  hasBirthDate: boolean;
  points: AnimalGrowthPoint[];
  startAgeDays: number | null;
  startWeightGrams: number | null;
  latestAgeDays: number | null;
  latestWeightGrams: number | null;
  totalGainGrams: number | null;
  spanDays: number | null;
  overallAdgGramsPerDay: number | null;
  peakAdgGramsPerDay: number | null;
  targetDeltaGrams: number | null;
  targetDeltaPct: number | null;
}

export interface CohortBenchmarkPoint {
  ageDays: number;
  meanWeightGrams: number;
  minWeightGrams: number;
  maxWeightGrams: number;
  sampleCount: number;
}

export interface ComparativeGrowthChartModel {
  series: AnimalGrowthSeries[];
  targetCurve: TargetWeightPoint[];
  cohortCurve: CohortBenchmarkPoint[];
  minAgeDays: number;
  maxAgeDays: number;
  maxWeightGrams: number;
  maxAdgGramsPerDay: number;
  minAdgGramsPerDay: number;
}