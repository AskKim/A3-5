/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The crash-log and support-bundle panel was 2,043 lines of cards and export
 * controls wrapped around its own state. It is now a 201-line composition shell over nine cards in
 * `src/components/diagnostics/`, and the rendered panel is byte-identical to the tree it came from.
 * PART 2 — FOR AI / DEVELOPERS: IMP-610, the `DiagnosticsAndSupportPanel` slice of
 * `handoff-component-decomposition`. Every moved block is byte-verbatim; the equivalence harness
 * dumps 8 states from a worktree pinned at the pre-split tip daf9dd65 and from this tree.
 * Allocated from `claims/IMP-610.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_610: ImprovementEntry = {
  id: 'IMP-610',
  claimToken: '3cf683dd-81ba-438e-bf61-86f5521614c9',
  title: 'The Crash Log & Support Panel Is A Composition Shell Over Named Cards',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/components/DiagnosticsAndSupportPanel.tsx',
    'src/components/diagnostics/diagnosticsTypes.ts',
    'src/components/diagnostics/useDiagnosticsBindings.ts',
    'src/components/diagnostics/DiagnosticsMetricsCard.tsx',
    'src/components/diagnostics/DiagnosticsStorageCard.tsx',
    'src/components/diagnostics/DiagnosticsRetentionCard.tsx',
    'src/components/diagnostics/DiagnosticsSupportExportCard.tsx',
    'src/components/diagnostics/DiagnosticsLogViewer.tsx',
    'src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx',
    'src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx',
    'src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx',
    'src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx',
    'src/components/README.md',
    'src/domain/improvements/claims/IMP-610.json',
    'src/domain/improvements/entries/imp-610.ts',
    'src/domain/improvements/prose/imp-610.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/components/diagnostics/useDiagnosticsBindings.ts',
      requiredSubstrings: [
        'export function useDiagnosticsBindings',
        'export type DiagnosticsBindings',
        'refreshDiagnostics',
        'handleBuildBundle',
        'handleDownloadLogsTxt',
        'handleDownloadLogsJson',
        'handleCopySupportText',
        'isDestructiveActionConfirmationValid',
        'useAsyncSubmitLock',
      ],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsSupportExportCard.tsx',
      requiredSubstrings: [
        'export function DiagnosticsSupportExportCard',
        'Pick<',
        'includeDataInBundle',
      ],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsLogViewer.tsx',
      requiredSubstrings: ['export function DiagnosticsLogViewer', 'setLogFilter', 'filteredEntries'],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsPhotoPrunerCard.tsx',
      requiredSubstrings: ['export function DiagnosticsPhotoPrunerCard', 'onAnalyzePhotoFootprint'],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsDatabaseHealthCard.tsx',
      requiredSubstrings: ['export function DiagnosticsDatabaseHealthCard', 'onScanDatabaseHealth'],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsCacheRecoveryCard.tsx',
      requiredSubstrings: [
        'export function DiagnosticsCacheRecoveryCard',
        'onPurgeCorruptedCaches',
        'rebuildConfirmPhrase',
      ],
    },
    {
      filePath: 'src/components/diagnostics/DiagnosticsImprovementsLogCard.tsx',
      requiredSubstrings: [
        'export function DiagnosticsImprovementsLogCard',
        'loadImprovementRegistryModule',
      ],
    },
    {
      filePath: 'src/components/DiagnosticsAndSupportPanel.tsx',
      requiredSubstrings: [
        'export function DiagnosticsAndSupportPanel',
        'useDiagnosticsBindings',
        '<DiagnosticsMetricsCard',
        '<DiagnosticsLogViewer',
        '<DiagnosticsPhotoPrunerCard',
        '<DiagnosticsImprovementsLogCard',
      ],
    },
  ],
};
