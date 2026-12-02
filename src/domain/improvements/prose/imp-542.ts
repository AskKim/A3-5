/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The written explanation for IMP-542, kept out of the boot payload.
 * PART 2 — FOR AI / DEVELOPERS:
 *
 * Lazily resolved prose for one frozen-part entry: `loadImprovementsProse()` dynamic-imports the
 * generated `./index.ts` beside this file, so the ledger renders the same words without them
 * riding in the data chunk.
 */
import type { ImprovementProse } from '../types';

export const PROSE_IMP_542: ImprovementProse = {
  summary:
    '`src/domain/reportGenerators.ts` was 2,973 lines: a 28-case `buildReportBody` switch followed by every one of the 28 builders, each closing over the same `ReportContext` and `ReportBodyHelpers`. The builders now live in `src/domain/reportGenerators/reports/` in nine family modules — `birthCalendarReports.ts`, `rosterReports.ts`, `incomeReports.ts`, `weightReports.ts`, `breedingReports.ts`, `healthReports.ts`, `stockReports.ts`, `economicsReports.ts` and `crmReports.ts` — with `diffDaysIso`, `isIsoWithinRange`, `formatAnimalRef`, `formatWeightRatePerDay`, `matchesAudienceFilter` and `buildMissingSpeciesReport` in `reportGenerators/reportHelpers.ts` and the `ReportContext`, `ReportBody` and `ReportBodyHelpers` shapes in `reportGenerators/reportContext.ts`. Every body was cut out by source line range rather than retyped, so column keys, row order, rounding, labels, empty messages and summary metrics are unchanged, and `buildReportBody` still has one `case` line per report id that calls the same builder with the same `ctx` and `helpers`. The file is now 360 lines; `generateSpeciesReport` and the `exportFormats` re-export block are untouched. 112 generated artifacts — every catalog report for a rabbit profile (`lbs_oz`) and a goat profile (`kg`), each unfiltered and with a sex-and-date filter, plus the unknown-species fallback, each as JSON, CSV, printable HTML and file name — are byte-identical between a worktree at 762883be (the pre-change tip) and the new tree, 591,295 bytes in total, SHA-256 `91a47e5a…` over the concatenated artifacts with nothing normalised. `src/domain/__tests__/reportModules.test.ts` covers the extracted modules directly: nine family builders (one per module) are called with a context mirroring `generateSpeciesReport` and must produce the same columns, rows, summary metrics and empty message the generator dispatches, plus the roster column contract, the weight-rate helper units and the CRM waitlist metric order.',
  userIntent:
    'Break the report generator into the modules its builders actually cluster into, so a reader or an agent can work on one report family without loading three thousand lines, and prove the generated reports did not change.',
  restorePlaybook: [
    'The dispatch is the contract: `buildReportBody` must keep one `case` line per report id and pass `ctx` and `helpers` through unchanged; if you add a report, add its case line and its builder in the family module and the catalog entry stays the source of ids.',
    'The builders only read the context and the helpers — `spShows`, `matchesFilter` and `matchesBreedingFilter` live in the helpers object built in `buildReportBody`, not in each module — so a new shared lookup belongs in `reportHelpers.ts` rather than in one family module.',
    'Column keys, labels, row order, rounding and summary metric order are the observable contract; the rendered artifacts at 762883be are the baseline, and `reportModules.test.ts` re-checks nine of the 28 builders against the generator.',
    'Re-measure before touching the snapshot helper: this row also mentioned a 603-family snapshot duplication, but current main has no `emptyWorkspaceCollections()` helper, so there was nothing to slice there.',
  ],
};
