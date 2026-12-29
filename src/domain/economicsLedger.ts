/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Adds up the money side of a project: costs, income, meat and pelt yields, and 4-H record book figures.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Re-export barrel. The types, helpers, feed allocation, margins, summaries and output code live under
 * `./economicsLedger/` by concern; every existing public export stays at this path.
 */

export { getLedgerCategoryLabel, calculateDressOutPercent } from './economicsLedger/shared';
export { computeFeedAllocationCostCents } from './economicsLedger/feed';
export { computeAnimalProfitMargins, computeLitterProfitMargins } from './economicsLedger/margins';
export { evaluateSpeciesEconomicsSummary, evaluateProcessingSummary, evaluateYouthProjectSummary } from './economicsLedger/summaries';
export { formatEconomicsLedgerCsv, formatProcessingLogsCsv, generateYouthProjectReportHtml } from './economicsLedger/output';
