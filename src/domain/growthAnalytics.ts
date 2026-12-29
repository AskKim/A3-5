/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Weight gain, comparative weights and litter survival.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Facade re-exporting growth chart models, day maths, survival and formatting from `growthAnalytics/`.
 */

export type { LitterSurvivalMetrics, ParentSurvivalPerformanceSummary } from './growthAnalytics/survival';
export { GROWTH_CHART_COLORS } from './growthAnalytics/chartModel';
export { diffCalendarDaysSigned, diffCalendarDaysNonNeg, resolveMeteorologicalSeason } from './growthAnalytics/dayMath';
export { evaluateLitterSurvivalAndMilestones } from './growthAnalytics/survival';
export { interpolateTargetWeightAtAge, buildAnimalGrowthSeries, buildWorkspaceCohortBenchmarkCurve } from './growthAnalytics/growthSeries';
export { buildComparativeGrowthChartModel } from './growthAnalytics/chartModel';
export { formatRateOfGain, gramsToAxisNumeric, formatCompactWeightAxisTick } from './growthAnalytics/formatting';