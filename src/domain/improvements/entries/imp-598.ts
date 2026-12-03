/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The data pipeline beneath the screens — universal import, archive and CSV
 * codecs, the daemon-side outbox, the platform bridge, the breeding writes, the vet-documents
 * vault, the crash log and the backup archive — now has tests over the paths it was missing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-598, the execution of `handoff-coverage-gaps-9` from the
 * measured 2026-12-03 report on 52423227 (universalPedigreeImporter 84.83 %, archiveAndCsvUtils
 * 81.23 %, useBreeding 76.19 %, localSyncChannels 89.72 %, platformBridge 83.97 %, vetDocsFolder
 * 82.75 %, crashLogger 91.77 %, backupArchive 88.80 % lines).
 * Allocated from `claims/IMP-598.json` (claimToken below). Registered through the generated
 * `./index.ts`; do not move this entry into a `registry-0N.ts` part file.
 */

import type { ImprovementEntry } from '../types';

export const IMP_598: ImprovementEntry = {
  id: 'IMP-598',
  claimToken: '2f4e9595-4261-42f4-a419-c5f75c00207d',
  title: 'The Data Pipeline Is Tested From Import To Backup',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/__tests__/universalPedigreeImporterFlows.test.ts',
    'src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts',
    'src/hooks/__tests__/useBreedingResiduals.test.ts',
    'src/storage/__tests__/localSyncChannelsBranches.test.ts',
    'src/engine/__tests__/platformBridgeBranches.test.ts',
    'src/storage/__tests__/vetDocsFolderBranches.test.ts',
    'src/storage/__tests__/crashLoggerBranches.test.ts',
    'src/domain/__tests__/backupArchiveBranches.test.ts',
    'docs/plans/handoff-coverage-gaps-9.yaml',
    'src/domain/improvements/claims/IMP-598.json',
    'src/domain/improvements/entries/imp-598.ts',
    'src/domain/improvements/prose/imp-598.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/universalPedigreeImporterFlows.test.ts',
      requiredSubstrings: ['creates the species the sheet names', 'skips rows that name nobody'],
    },
    {
      filePath: 'src/engine/__tests__/archiveAndCsvUtilsBranches.test.ts',
      requiredSubstrings: ['unpacks a zip into text and photo entries', 'binary magic header'],
    },
    {
      filePath: 'src/hooks/__tests__/useBreedingResiduals.test.ts',
      requiredSubstrings: ['logs a pairing through the hook', 'exposes all five lifecycle writes'],
    },
    {
      filePath: 'src/storage/__tests__/localSyncChannelsBranches.test.ts',
      requiredSubstrings: ['saves, reads back and clears the pause checkpoint', 'never checkpointed'],
    },
    {
      filePath: 'src/engine/__tests__/platformBridgeBranches.test.ts',
      requiredSubstrings: ['reports a plain browser as a browser', 'reports an Android WebView'],
    },
    {
      filePath: 'src/storage/__tests__/vetDocsFolderBranches.test.ts',
      requiredSubstrings: ['reports the folder as unsupported', 'asks for a folder'],
    },
    {
      filePath: 'src/storage/__tests__/crashLoggerBranches.test.ts',
      requiredSubstrings: ['falls back to a seven-day window', 'refuses a window the app does not offer'],
    },
    {
      filePath: 'src/domain/__tests__/backupArchiveBranches.test.ts',
      requiredSubstrings: ['files every image under a clean species/animal folder', 'scopes a photos-only archive'],
    },
  ],
};
