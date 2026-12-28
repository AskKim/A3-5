/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

export type { LitterSurvivalMetrics, ParentSurvivalPerformanceSummary } from './growthAnalytics/survival';
export { GROWTH_CHART_COLORS } from './growthAnalytics/chartModel';
export { diffCalendarDaysSigned, diffCalendarDaysNonNeg, resolveMeteorologicalSeason } from './growthAnalytics/dayMath';
export { evaluateLitterSurvivalAndMilestones } from './growthAnalytics/survival';
export { interpolateTargetWeightAtAge, buildAnimalGrowthSeries, buildWorkspaceCohortBenchmarkCurve } from './growthAnalytics/growthSeries';
export { buildComparativeGrowthChartModel } from './growthAnalytics/chartModel';
export { formatRateOfGain, gramsToAxisNumeric, formatCompactWeightAxisTick } from './growthAnalytics/formatting';