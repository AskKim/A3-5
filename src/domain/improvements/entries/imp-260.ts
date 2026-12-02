/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Finish the Pre-Rename Cleanup and Strip It From Every Artifact.
 * PART 2 — FOR AI / DEVELOPERS: IMP-260, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-260.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_260: ImprovementEntry = {
  id: 'IMP-260',
  title: 'Finish the Pre-Rename Cleanup and Strip It From Every Artifact',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/namingPolicy.ts',
    'src/domain/__tests__/namingPolicy.test.ts',
    'scripts/verify-naming.ts',
    'src/storage/localSyncChannels.ts',
    'src/engine/storage/resilientStorageAdapter.ts',
    'docs/decisions/0003-retire-pre-rename-storage-names.md',
    'CHANGELOG.md',
  ],
  invariants: [
    {
      filePath: 'src/storage/localSyncChannels.ts',
      requiredSubstrings: ["BACKUP_SYNC_HANDLE_KEY = 'backup_sync_folder'"],
      forbiddenSubstrings: ['backup_sink_folder'],
    },
    {
      filePath: 'src/engine/storage/resilientStorageAdapter.ts',
      requiredSubstrings: ["PORTABLE_STORAGE_BUNDLE_FORMAT = 'engine-storage-bundle'"],
      forbiddenSubstrings: ['core-storage-bundle'],
    },
    {
      filePath: 'src/domain/namingPolicy.ts',
      requiredSubstrings: ['ALLOW_MARKER', 'ARCHIVE_DIR'],
    },
  ],
};
