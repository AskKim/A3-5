/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pedigree explorer was 2,470 lines of ancestry markup wrapped around the
 * chart's own state. It is now a 57-line composition shell over ten modules in
 * `src/components/pedigree/`, and the rendered chart is byte-identical to the tree it came from.
 * PART 2 — FOR AI / DEVELOPERS: IMP-607, the `PedigreeScreen` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 15 states from a worktree pinned at the pre-split tip da803519 and from this tree.
 * Allocated from `claims/IMP-607.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_607: ImprovementEntry = {
  id: 'IMP-607',
  claimToken: '1a6d1e9c-8e5f-4056-b620-6fe7dd776c0e',
  title: 'The Pedigree Screen Is A Composition Shell Over Named Chart Panels',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/PedigreeScreen.tsx',
    'src/components/pedigree/pedigreeTypes.ts',
    'src/components/pedigree/usePedigreeScreenBindings.tsx',
    'src/components/pedigree/PedigreeControlsPanel.tsx',
    'src/components/pedigree/PedigreeCanvas.tsx',
    'src/components/pedigree/PedigreeBreadcrumb.tsx',
    'src/components/pedigree/PedigreeOffspringStrip.tsx',
    'src/components/pedigree/PedigreeFounderAnalytics.tsx',
    'src/components/pedigree/PedigreeLinkParentDialog.tsx',
    'src/components/pedigree/BlankTemplatePrintPreview.tsx',
    'src/components/pedigree/PedigreeEmptyState.tsx',
    'src/components/README.md',
    'src/domain/improvements/claims/IMP-607.json',
    'src/domain/improvements/entries/imp-602.ts',
    'src/domain/improvements/prose/imp-602.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
      requiredSubstrings: [
        'export function usePedigreeScreenBindings',
        'expandedGen3Branches',
        'buildPedigreeBranchViewport',
        'gen0To3BaseMap',
        'fetchAndMergeBranchAncestors',
        'handleOpenPrintModal',
      ],
    },
    {
      filePath: 'src/components/pedigree/usePedigreeScreenBindings.tsx',
      requiredSubstrings: [
        'analyzePedigreeTree',
        'analyzeAlleleProvenance',
        'dimUniqueAncestors',
        'showRegistrationFlags',
      ],
    },
    {
      filePath: 'src/components/pedigree/PedigreeControlsPanel.tsx',
      requiredSubstrings: ['export function PedigreeControlsPanel', 'Export .HTM / Print PDF'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeCanvas.tsx',
      requiredSubstrings: ['export function PedigreeCanvas'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeBreadcrumb.tsx',
      requiredSubstrings: ['export function PedigreeBreadcrumb', 'Pedigree trail'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeOffspringStrip.tsx',
      requiredSubstrings: ['export function PedigreeOffspringStrip'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeFounderAnalytics.tsx',
      requiredSubstrings: ['FounderAndHeritabilityPanel', 'mode="pedigree"'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeLinkParentDialog.tsx',
      requiredSubstrings: ['export function PedigreeLinkParentDialog', 'Include Archived'],
    },
    {
      filePath: 'src/components/pedigree/BlankTemplatePrintPreview.tsx',
      requiredSubstrings: ['export function BlankTemplatePrintPreview', 'blankFilename'],
    },
    {
      filePath: 'src/components/pedigree/PedigreeEmptyState.tsx',
      requiredSubstrings: ['export function PedigreeEmptyState', 'Print / Export Blank Pedigree Template'],
    },
    {
      filePath: 'src/components/PedigreeScreen.tsx',
      requiredSubstrings: [
        'export function PedigreeScreen',
        'usePedigreeScreenBindings',
        '<PedigreeCanvas',
      ],
    },
  ],
};
