/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move the Print-Stage Presenters Into the Document-Export Feature.
 * PART 2 — FOR AI / DEVELOPERS: IMP-168, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-168.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_168: ImprovementEntry = {
  id: 'IMP-168',
  title: 'Move the Print-Stage Presenters Into the Document-Export Feature',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/features/document-export/printStagePresenters.ts',
    'src/features/document-export/index.ts',
    'src/utils/webFileActions.ts',
    'src/components/PrintPreviewModal.tsx',
    'src/components/__tests__/printPreviewHelpers.test.ts',
    'src/components/__tests__/printPreviewFileActions.test.ts',
    'src/domain/improvements/registry-part-03.ts',
    'src/domain/improvements/registry-part-04.ts',
    'EXTRACTION_INVENTORY.md',
    'docs/plans/handoff-modularity-reusability.yaml',
    'IMPROVEMENTS.md',
    'MODULES.md',
  ],
  invariants: [
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: ['@features/document-export'],
      rationale:
        'The modal must keep consuming the feature presenters instead of re-inlining its own copy of the CSS scoping and sanitising rules.',
    },
    {
      filePath: 'src/features/document-export/printStagePresenters.ts',
      requiredSubstrings: ['export function clampPreviewZoom', 'sanitizePrintStageHtml'],
      rationale:
        'The presenters are the shared contract for printable surfaces; losing either symbol sends the UI back to a component-local copy.',
    },
  ],
};
