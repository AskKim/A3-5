/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Builds the data a growth chart draws.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Comparative growth chart model and shared chart colours.
 */

import {
  Animal,
  AnimalGrowthSeries,
  CareLog,
  ComparativeGrowthChartModel,
  isSameSpecies,
  normalizeTargetWeightCurve,
  SpeciesProfile,
  todayDateIso,
} from './shared';
import {
  P_GROWTH_CHESTNUT,
  P_GROWTH_CRIMSON,
  P_GROWTH_OLIVE,
  P_GROWTH_PLUM,
  P_GROWTH_SAGE,
  P_GROWTH_SLATE,
  P_GROWTH_TEAL,
  P_GROWTH_TERRA,
} from '../themePalette';
import {
  buildAnimalGrowthSeries,
  buildWorkspaceCohortBenchmarkCurve,
} from './growthSeries';

export const GROWTH_CHART_COLORS: ReadonlyArray<string> = [
  P_GROWTH_SAGE, // Workspace sage
  P_GROWTH_TERRA, // Terracotta
  P_GROWTH_SLATE, // Slate blue
  P_GROWTH_CHESTNUT, // Warm chestnut
  P_GROWTH_PLUM, // Plum
  P_GROWTH_TEAL, // Deep teal
  P_GROWTH_CRIMSON, // Crimson
  P_GROWTH_OLIVE, // Olive
];


/**
 * Builds the complete multi-animal Comparative Rate of Gain chart model on an age-in-days axis
 * with optional Target/Goal curve and Cohort Benchmark overlays.
 */
export function buildComparativeGrowthChartModel(params: {
  animals: Animal[];
  selectedAnimalIds: string[];
  careLogs: CareLog[];
  speciesProfile: SpeciesProfile;
  includeCohortBenchmark?: boolean;
  includeTargetCurve?: boolean;
  referenceDateIso?: string;
}): ComparativeGrowthChartModel {
  const {
    animals,
    selectedAnimalIds,
    careLogs,
    speciesProfile,
    includeCohortBenchmark = true,
    includeTargetCurve = true,
    referenceDateIso = todayDateIso(),
  } = params;

  const targetCurve = normalizeTargetWeightCurve(speciesProfile.targetWeightCurve);
  const speciesAnimals = animals.filter((a) => isSameSpecies(a.species, speciesProfile.name));
  const byId = new Map(speciesAnimals.map((a) => [a.id, a]));

  const series: AnimalGrowthSeries[] = [];
  for (const id of selectedAnimalIds) {
    const animal = byId.get(id);
    if (!animal) continue;
    series.push(
      buildAnimalGrowthSeries({
        animal,
        careLogs,
        targetCurve,
        referenceDateIso,
      })
    );
  }

  const cohortCurve = includeCohortBenchmark
    ? buildWorkspaceCohortBenchmarkCurve({
        animals: speciesAnimals,
        careLogs,
        speciesName: speciesProfile.name,
        referenceDateIso,
      })
    : [];

  const allAges: number[] = [];
  const allWeights: number[] = [];
  const allAdgs: number[] = [];

  for (const s of series) {
    for (const pt of s.points) {
      allAges.push(pt.ageDays);
      allWeights.push(pt.weightGrams);
      if (pt.segmentAdgGramsPerDay !== null) {
        allAdgs.push(pt.segmentAdgGramsPerDay);
      }
    }
  }
  for (const tp of includeTargetCurve ? targetCurve : []) {
    allAges.push(tp.ageDays);
    allWeights.push(tp.weightGrams);
  }
  for (const cp of cohortCurve) {
    allAges.push(cp.ageDays);
    allWeights.push(cp.meanWeightGrams);
  }

  const minAgeDays = allAges.length > 0 ? Math.min(0, ...allAges) : 0;
  const maxAgeDays = allAges.length > 0 ? Math.max(21, ...allAges) : 90;
  const maxWeightGrams = allWeights.length > 0 ? Math.max(500, ...allWeights) : 4536;
  const maxAdgGramsPerDay = allAdgs.length > 0 ? Math.max(10, ...allAdgs) : 50;
  const minAdgGramsPerDay = allAdgs.length > 0 ? Math.min(0, ...allAdgs) : 0;

  return {
    series,
    targetCurve,
    cohortCurve,
    minAgeDays,
    maxAgeDays,
    maxWeightGrams,
    maxAdgGramsPerDay,
    minAdgGramsPerDay,
  };
}

