/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree workbench, the settings hub, the PDF extractor, the OPFS stream,
 * the workspace health check and the feed-tag OCR adapter now have tests over the paths they were
 * missing — the largest dark surfaces left after IMP-490, IMP-515 and IMP-540.
 * PART 2 — FOR AI / DEVELOPERS: IMP-582, the execution of `handoff-coverage-gaps-5` from the measured
 * 2026-12-02 report on e1e58e6d (PedigreeScreen 76.53 %, SettingsAndSyncScreen 49.20 %,
 * pdfDocumentExtractor 69.10 %, opfsStream 75.00 %, dataHealthCheck 75.36 %, feedTagOcr 2.63 % lines).
 * Allocated from `claims/IMP-582.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_582: ImprovementEntry = {
  id: 'IMP-582',
  claimToken: 'e1081297-d734-4b20-91ff-636026f77452',
  title: 'The Pedigree Workbench, Settings Hub And Remaining Engine Seams Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/__tests__/pedigreeScreenModes.render.test.tsx',
    'src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx',
    'src/engine/primitives/__tests__/pdfDocumentExtractor.test.ts',
    'src/engine/storage/__tests__/opfsStream.test.ts',
    'src/domain/__tests__/dataHealthCheck.test.ts',
    'src/storage/__tests__/feedTagOcr.test.ts',
    'docs/plans/handoff-coverage-gaps-5.yaml',
    'src/domain/improvements/claims/IMP-582.json',
    'src/domain/improvements/entries/imp-582.ts',
    'src/domain/improvements/prose/imp-582.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/__tests__/pedigreeScreenModes.render.test.tsx',
      requiredSubstrings: ['Known 3-Gen: 14/14', 'Expand All Gen 4+'],
    },
    {
      filePath: 'src/components/__tests__/settingsAndSyncScreenFlows.render.test.tsx',
      requiredSubstrings: ['Workspace preferences saved successfully.', 'Storage is above 90% of quota'],
    },
    {
      filePath: 'src/engine/primitives/__tests__/pdfDocumentExtractor.test.ts',
      requiredSubstrings: ['password-protected or encrypted', 'Hello world from hex'],
    },
    {
      filePath: 'src/engine/storage/__tests__/opfsStream.test.ts',
      requiredSubstrings: ['OPFS chunk writer is already closed.', 'disk on fire'],
    },
    {
      filePath: 'src/domain/__tests__/dataHealthCheck.test.ts',
      requiredSubstrings: ['1 dangling parent link', 'visible again'],
    },
    {
      filePath: 'src/storage/__tests__/feedTagOcr.test.ts',
      requiredSubstrings: ['4291A-0814', 'Loading local OCR recognizer...'],
    },
  ],
};
