/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A JSON record with no name and no tattoo no longer joins the herd; the
 * import says how many it skipped instead of leaving "Unnamed" rows behind.
 * PART 2 — FOR AI / DEVELOPERS: IMP-401 (click-through audit: incomplete imported records).
 */
import type { ImprovementEntry } from '../types';

export const IMP_401: ImprovementEntry = {
  id: 'IMP-401',
  claimToken: '73cd1e60-da11-4f7c-984a-d87273bd6544',
  title: 'An Imported Animal Has To Name Itself',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/domain/importedAnimalCompleteness.ts',
    'src/hooks/workspaceStore/backupImportController.ts',
    'src/domain/__tests__/importedAnimalCompleteness.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/importedAnimalCompleteness.ts',
      requiredSubstrings: ['isIdentifiableImportedAnimal', 'partitionIdentifiableImportedAnimals'],
    },
    {
      filePath: 'src/hooks/workspaceStore/backupImportController.ts',
      requiredSubstrings: ['partitionIdentifiableImportedAnimals', 'describeSkippedImportedAnimals'],
    },
  ],
};