/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The 2,973-line report generator is now a 360-line dispatcher over nine report-family modules, moved without changing one byte of any generated report.
 * PART 2 — FOR AI / DEVELOPERS: IMP-542, allocated from `claims/IMP-542.json` (claimToken below).
 *
 * `src/domain/reportGenerators.ts` held the 28-case `buildReportBody` switch and all 28 builders in
 * one file. The builders moved verbatim into `src/domain/reportGenerators/reports/` by family —
 * birthCalendar, roster, income, weight, breeding, health, stock, economics and crm — with the shared
 * helpers in `reportHelpers.ts` and the context/body types in `reportContext.ts`. `buildReportBody`
 * keeps one `case` line per report id dispatching to the same builder with the same `ctx` and
 * `helpers`; `generateSpeciesReport`, the audience filters and the `exportFormats` re-export block are
 * unchanged. Every builder body was sliced out by source line range, so column keys, row order,
 * rounding, labels, empty messages and summary metrics are byte-identical, and every generated report
 * was compared against a worktree at the pre-change tip.
 */
import type { ImprovementEntry } from '../types';

export const IMP_542: ImprovementEntry = {
  id: 'IMP-542',
  claimToken: '0d1e4de2-9004-41ff-bd0d-1095e65ac1b3',
  title: 'Each Report Family Builds Its Own Body',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/reportGenerators.ts',
    'src/domain/reportGenerators/reportContext.ts',
    'src/domain/reportGenerators/reportHelpers.ts',
    'src/domain/reportGenerators/reports/birthCalendarReports.ts',
    'src/domain/reportGenerators/reports/rosterReports.ts',
    'src/domain/reportGenerators/reports/incomeReports.ts',
    'src/domain/reportGenerators/reports/weightReports.ts',
    'src/domain/reportGenerators/reports/breedingReports.ts',
    'src/domain/reportGenerators/reports/healthReports.ts',
    'src/domain/reportGenerators/reports/stockReports.ts',
    'src/domain/reportGenerators/reports/economicsReports.ts',
    'src/domain/reportGenerators/reports/crmReports.ts',
    'src/domain/__tests__/reportModules.test.ts',
    'src/domain/improvements/entries/imp-542.ts',
    'src/domain/improvements/prose/imp-542.ts',
    'src/domain/improvements/claims/IMP-542.json',
  ],
  invariants: [
    {
      filePath: 'src/domain/reportGenerators.ts',
      requiredSubstrings: [
        'switch (ctx.spec.id) {',
        "return rosterReport(ctx, helpers);",
        "const helpers: ReportBodyHelpers = { spShows, matchesFilter, matchesBreedingFilter };",
        "} from './reportGenerators/exportFormats';",
      ],
    },
    {
      filePath: 'src/domain/reportGenerators/reports/rosterReports.ts',
      requiredSubstrings: ['export function rosterReport('],
    },
  ],
};
