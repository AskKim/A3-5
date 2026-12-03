/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The print preview was 1,936 lines of export controls and an iframe stage
 * wrapped around the printing state. It is now a 779-line shell over seven modules in
 * `src/components/print-preview/`, and the rendered preview is byte-identical to the tree it came from.
 * PART 2 — FOR AI / DEVELOPERS: IMP-611, the `PrintPreviewModal` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 13 states from a worktree pinned at the pre-split tip daf9dd65 and from this tree.
 * Allocated from `claims/IMP-611.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_611: ImprovementEntry = {
  id: 'IMP-611',
  claimToken: 'a5118e41-d417-4044-8313-2027a5dc655c',
  title: 'The Print Preview Is A Composition Shell Over Named Export Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/PrintPreviewModal.tsx',
    'src/components/print-preview/printPreviewTypes.tsx',
    'src/components/print-preview/PreviewToolbar.tsx',
    'src/components/print-preview/PedigreeStylePanel.tsx',
    'src/components/print-preview/BinderOptionsPanel.tsx',
    'src/components/print-preview/BatchPrintPanel.tsx',
    'src/components/print-preview/PreviewNotices.tsx',
    'src/components/print-preview/PreviewStage.tsx',
    'src/components/README.md',
    'src/domain/improvements/claims/IMP-611.json',
    'src/domain/improvements/entries/imp-611.ts',
    'src/domain/improvements/prose/imp-611.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/PrintPreviewModal.tsx',
      requiredSubstrings: [
        'export function PrintPreviewModal',
        'const controller: PrintPreviewController = {',
        'formatPrintPreviewFileError',
        'runPrintPreviewFileAction',
        '<PreviewStage {...props} {...controller} />',
      ],
    },
    {
      filePath: 'src/components/print-preview/printPreviewTypes.tsx',
      requiredSubstrings: [
        'export interface PrintPreviewModalProps',
        'export interface PrintPreviewController',
        'export type PrintPreviewBindings',
      ],
    },
    {
      filePath: 'src/components/print-preview/PreviewToolbar.tsx',
      requiredSubstrings: ['export function PreviewToolbar', 'Zoom out preview', 'Download .HTM'],
    },
    {
      filePath: 'src/components/print-preview/PedigreeStylePanel.tsx',
      requiredSubstrings: [
        'export function PedigreeStylePanel',
        'Pedigree export format',
        'Shareable Card (.HTML)',
      ],
    },
    {
      filePath: 'src/components/print-preview/BinderOptionsPanel.tsx',
      requiredSubstrings: ['export function BinderOptionsPanel', 'includeCoverAndSignature'],
    },
    {
      filePath: 'src/components/print-preview/BatchPrintPanel.tsx',
      requiredSubstrings: ['export function BatchPrintPanel', 'getBatchPrintLayoutSpec'],
    },
    {
      filePath: 'src/components/print-preview/PreviewNotices.tsx',
      requiredSubstrings: ['export function PreviewNotices', 'ColorGeneticsNotice', 'printBlockedMessage'],
    },
    {
      filePath: 'src/components/print-preview/PreviewStage.tsx',
      requiredSubstrings: ['export function PreviewStage', 'srcDoc={htmlContent}', 'overscrollBehavior'],
    },
  ],
};
