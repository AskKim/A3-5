/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The Backup Sync Folder Answers Before It Writes.
 * PART 2 — FOR AI / DEVELOPERS: IMP-353. The Backup Sync Folder Answers Before It Writes. Registered through
 * `./index.ts`; never move it into a `registry-part-0N.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_353: ImprovementEntry = {
id: 'IMP-353',
    claimToken: '7808341f-0d07-4680-b8e7-2d3c9f7d3be6',
    title: 'The Backup Sync Folder Answers Before It Writes',
    category: 'diagnostics-sync',
    release: 'alpha-3',
    source: 'session',
    decidedOn: '2026-11-30',
    status: 'active',
    files: [
      'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
      'vitest.config.ts',
      'src/domain/improvements/entries/imp-353.ts',
      'scripts/chunk-budget.json',
      'docs/plans/handoff-coverage-ratchet.yaml',
      'IMPROVEMENTS.md',
    ],
    invariants: [
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          'reads only peer deltas and writes its own delta plus the master snapshot',
          'stops scanning after the peer-file batch limit',
          'skips encrypted peers without a passphrase and decrypts them when it matches',
        ],
      },
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          "'pedigree-vault-archive:true'",
          'Archive sync file handle does not support createWritable().',
        ],
      },
      {
        filePath: 'src/storage/__tests__/localSyncChannelsFolderSync.test.ts',
        requiredSubstrings: [
          'resumes a persisted folder sync only while permission is granted',
          "reason: 'permission_required', folderName: 'Farm Sync'",
        ],
      },
      {
        filePath: 'scripts/chunk-budget.json',
        requiredSubstrings: ['"dataChunkKiB":'],
      },
      {
        filePath: 'vitest.config.ts',
        requiredSubstrings: ["'src/storage/**': { statements:", 'thresholds: {'],
      },
    ],
};
