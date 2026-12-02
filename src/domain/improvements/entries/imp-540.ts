/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The sample herd's three delete buttons, the herd workbench, the print
 * preview, the import/export hub and the SQLite store now have tests over the paths they were
 * missing — the largest dark surfaces left after IMP-490 and IMP-515.
 * PART 2 — FOR AI / DEVELOPERS: IMP-540, the execution of `handoff-coverage-gaps-4` from the measured
 * 2026-12-02 report on 1170112f (sampleData 58.89 %, HerdScreen 75.37 %, PrintPreviewModal 67.45 %,
 * ImportExportHubScreen 74.59 %, webSqliteAdapter 89.72 % lines). Allocated from `claims/IMP-540.json`
 * (claimToken below). Registered through the generated `./index.ts`; do not move this entry into a
 * `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_540: ImprovementEntry = {
  id: 'IMP-540',
  claimToken: 'feb283e3-8a7b-4030-b3ec-9531a8c67d80',
  title: 'The Sample Purges, Herd Workbench And Storage Exports Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/__tests__/sampleDataPurge.test.ts',
    'src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx',
    'src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx',
    'src/components/__tests__/printPreviewModes.render.test.tsx',
    'src/components/__tests__/importExportHubModes.render.test.tsx',
    'src/storage/__tests__/webSqliteAdapterDarkPaths.test.ts',
    'docs/plans/handoff-coverage-gaps-4.yaml',
    'src/domain/improvements/claims/IMP-540.json',
    'src/domain/improvements/entries/imp-540.ts',
    'src/domain/improvements/prose/imp-540.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/sampleDataPurge.test.ts',
      requiredSubstrings: ['seed-goat-care', 'reports nothing removed for a species that holds no records'],
    },
    {
      filePath: 'src/components/__tests__/herdScreenBulkAndFilters.render.test.tsx',
      requiredSubstrings: ['Register First Rabbit', 'No rabbit records match this filter.'],
    },
    {
      filePath: 'src/components/__tests__/herdScreenModalsAndBatchPrint.render.test.tsx',
      requiredSubstrings: ['family_portrait', 'archives/hazel.zip'],
    },
    {
      filePath: 'src/components/__tests__/printPreviewModes.render.test.tsx',
      requiredSubstrings: ['Formal Certificate', 'data-preserve-accent-ink'],
    },
    {
      filePath: 'src/components/__tests__/importExportHubModes.render.test.tsx',
      requiredSubstrings: ['HerdBoss', 'passphrase'],
    },
    {
      filePath: 'src/storage/__tests__/webSqliteAdapterDarkPaths.test.ts',
      requiredSubstrings: ['fallbackSnapshot', 'rebuildCleanDatabase'],
    },
  ],
};
