/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The herd screen moves its care log, batch-print preview, weight sparkline, certificate lightbox and modal boundary into their own files.
 * PART 2 — FOR AI / DEVELOPERS: IMP-436, allocated from `claims/IMP-436.json` (claimToken below), and one
 * row of the file-size handoff. Extractions are moves: code copied, identifiers, props, DOM, class
 * names and ids unchanged, each landed with its screen's render tests green.
 */
import type { ImprovementEntry } from '../types';

export const IMP_436: ImprovementEntry = {
  id: 'IMP-436',
  claimToken: '45aea51d-5182-4ccd-b369-4181ae5ac6ed',
  title: 'The Herd Screen Sheds Its Care Journal and Print Pieces',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/components/HerdScreen.tsx',
    'src/components/herd/HerdCareJournal.tsx',
    'src/components/herd/HerdBatchPrintPreview.tsx',
    'src/components/herd/WeightTrendSvg.tsx',
    'src/components/herd/HerdLegLightbox.tsx',
    'src/components/herd/HerdModalSuspenseBoundary.tsx',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/entries/imp-283.ts',
    'docs/plans/handoff-file-size.yaml',
    'EXTRACTION_INVENTORY.md',
    'MODULES.md',
    'IMPROVEMENTS.md',
    'src/domain/improvements/claims/IMP-436.json',
    'src/domain/improvements/entries/imp-436.ts',
    'src/domain/improvements/prose/imp-436.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/HerdScreen.tsx',
      requiredSubstrings: ['HerdCareJournal', 'HerdBatchPrintPreview'],
    },
    {
      filePath: 'src/components/herd/HerdCareJournal.tsx',
      requiredSubstrings: ['export function HerdCareJournal('],
    },
    {
      filePath: 'src/components/herd/HerdBatchPrintPreview.tsx',
      requiredSubstrings: ['export function HerdBatchPrintPreview(', 'generateBatchPrintHtml'],
    },
  ],
};
