/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The external platform importer is a composition shell. Its header, its
 * source-platform and default-species combobox, its staging controls, its preview summary, its CSV
 * column mapper, its review regions and its commit bar now live in `src/components/external-importer/`,
 * its state, probes, parsers and handlers live in one bindings hook, and the 2,243-line panel is a
 * 44-line shell that mounts them.
 * PART 2 — FOR AI / DEVELOPERS: IMP-609, the `ExternalImporterPanel` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 5 states from a worktree pinned at the pre-split tip f7893235 and from the landed tree and
 * compares them.
 * Allocated from `claims/IMP-609.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_609: ImprovementEntry = {
  id: 'IMP-609',
  claimToken: 'bbc4f133-445b-476e-9991-ddb93cf3d5c6',
  title: 'The External Importer Panel Is A Composition Shell Over Named Sections',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/external-importer/ExternalImporterHeader.tsx',
    'src/components/external-importer/PlatformSpeciesSelector.tsx',
    'src/components/external-importer/ArchiveStagingSection.tsx',
    'src/components/external-importer/ImportPreviewSection.tsx',
    'src/components/external-importer/ImportMappingSection.tsx',
    'src/components/external-importer/ImportReviewSection.tsx',
    'src/components/external-importer/ImportCommitSection.tsx',
    'src/components/external-importer/useExternalImporterBindings.tsx',
    'src/components/external-importer/externalImporterTypes.ts',
    'docs/plans/handoff-component-decomposition.yaml',
    'src/domain/improvements/claims/IMP-609.json',
    'src/domain/improvements/entries/imp-609.ts',
    'src/domain/improvements/prose/imp-609.ts',
  ],
  invariants: [
    {
      filePath: 'src/components/external-importer/ExternalImporterHeader.tsx',
      requiredSubstrings: [
        'export function ExternalImporterHeader',
        'External Platform Importer',
        'importer.badge',
      ],
    },
    {
      filePath: 'src/components/external-importer/PlatformSpeciesSelector.tsx',
      requiredSubstrings: [
        'export function PlatformSpeciesSelector',
        'aria-activedescendant',
        'speciesOptionRefs',
        'stepEnabledComboboxIndex',
      ],
    },
    {
      filePath: 'src/components/external-importer/ArchiveStagingSection.tsx',
      requiredSubstrings: [
        'export function ArchiveStagingSection',
        'Download Starter CSV Template',
        'effectiveParseError',
      ],
    },
    {
      filePath: 'src/components/external-importer/ImportPreviewSection.tsx',
      requiredSubstrings: [
        'export function ImportPreviewSection',
        'ImportMappingSection',
        'ImportReviewSection',
        'ImportCommitSection',
      ],
    },
    {
      filePath: 'src/components/external-importer/ImportMappingSection.tsx',
      requiredSubstrings: [
        'export function ImportMappingSection',
        'Reset Auto-Mapping',
        'unresolvedParentLinks',
        'evaluateWorkloadForTier',
      ],
    },
    {
      filePath: 'src/components/external-importer/ImportReviewSection.tsx',
      requiredSubstrings: [
        'export function ImportReviewSection',
        'showImportLifecycleList',
        'role="progressbar"',
      ],
    },
    {
      filePath: 'src/components/external-importer/ImportCommitSection.tsx',
      requiredSubstrings: [
        'export function ImportCommitSection',
        'Inspect ZIP Manifest',
        'handleCommit',
      ],
    },
    {
      filePath: 'src/components/external-importer/useExternalImporterBindings.tsx',
      requiredSubstrings: [
        'export function useExternalImporterBindings',
        'export type ExternalImporterBindings = ReturnType<typeof useExternalImporterBindings>',
        'parseExternalImportOffThread',
        'handleCommit',
      ],
    },
    {
      filePath: 'src/components/external-importer/externalImporterTypes.ts',
      requiredSubstrings: ['ExternalImporterPanelProps', 'onCommitImport'],
    },
    {
      filePath: 'src/components/ExternalImporterPanel.tsx',
      requiredSubstrings: [
        "from './external-importer/ImportPreviewSection'",
        'useExternalImporterBindings(props)',
      ],
    },
  ],
};
