/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The archive worker, the herd screen's print and archive paths, the JSON
 * fallback store and five untested panels now have tests, taking the whole suite past 80 % statements.
 * PART 2 — FOR AI / DEVELOPERS: IMP-490, the execution of `handoff-coverage-gaps-2` from the measured
 * 2026-12-02 suite. Allocated from `claims/IMP-490.json` (claimToken below). Registered through the
 * generated `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_490: ImprovementEntry = {
  id: 'IMP-490',
  claimToken: 'dd1075d8-4209-4b10-b9e2-a97b11eb5bff',
  title: 'The Archive Worker, The Herd Print Paths And The Fallback Store Are Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/storage/__tests__/archiveAndImportWorker.test.ts',
    'src/storage/__tests__/archiveAndImportWorkerOpfs.test.ts',
    'src/components/__tests__/herdScreenStoreProps.test.ts',
    'src/components/__tests__/herdScreenPrintAndArchive.render.test.tsx',
    'src/storage/__tests__/webSqliteAdapterJsonFallbackCollections.test.ts',
    'src/storage/__tests__/support/collectionFixtures.ts',
    'src/storage/__tests__/webSqliteAdapterCollections.test.ts',
    'src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx',
    'src/components/__tests__/CalendarIntegrationModals.render.test.tsx',
    'src/components/__tests__/herdLightboxes.render.test.tsx',
    'src/app/__tests__/pedigreePdfActions.test.ts',
    'docs/plans/handoff-coverage-gaps-2.yaml',
    'src/domain/improvements/claims/IMP-490.json',
    'src/domain/improvements/entries/imp-490.ts',
    'src/domain/improvements/prose/imp-490.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/__tests__/archiveAndImportWorker.test.ts',
      requiredSubstrings: [
        "kind: 'buildCompleteBackupZip'",
        "kind: 'parseExternalImport'",
        "kind: 'inspectBackupArchive'",
        'Unsupported archive worker operation.',
      ],
    },
    {
      filePath: 'src/storage/__tests__/archiveAndImportWorkerOpfs.test.ts',
      requiredSubstrings: ['buildCompleteBackupZipToOpfsTmp', 'opfsTempFileName', 'keepActiveAfterWrite'],
    },
    {
      filePath: 'src/components/__tests__/herdScreenStoreProps.test.ts',
      requiredSubstrings: [
        'buildHerdScreenProps',
        'onToggleIncludePhotoOnPedigree',
        'toHaveBeenCalledWith(draft, undefined, photos)',
      ],
    },
    {
      filePath: 'src/components/__tests__/herdScreenPrintAndArchive.render.test.tsx',
      requiredSubstrings: ['Cage Card', 'Batch Print (1)', 'Open /archives'],
    },
    {
      filePath: 'src/storage/__tests__/webSqliteAdapterJsonFallbackCollections.test.ts',
      requiredSubstrings: ['saveJudgeExpense', 'deleteJudgeExpense', 'queryPedigreeBranchAncestorsExist'],
    },
    {
      filePath: 'src/storage/__tests__/support/collectionFixtures.ts',
      requiredSubstrings: ['export function makeJudgeExpense', 'export const FULL'],
    },
    {
      filePath: 'src/components/__tests__/DevelopmentErrorBoundary.render.test.tsx',
      requiredSubstrings: ['Retry Developer Panel', 'Download Crash Logs'],
    },
    {
      filePath: 'src/components/__tests__/CalendarIntegrationModals.render.test.tsx',
      requiredSubstrings: ['Confirm Online Calendar Sync', 'onFallbackOfflineIcs'],
    },
    {
      filePath: 'src/app/__tests__/pedigreePdfActions.test.ts',
      requiredSubstrings: ['buildAndDownloadPedigreePdf', 'buildAndDownloadBlankPedigreePdf'],
    },
  ],
};
