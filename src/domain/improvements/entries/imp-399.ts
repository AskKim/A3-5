/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A JSON record with no name and no tattoo no longer joins the herd; the
 * import says how many it skipped instead of leaving "Unnamed" rows behind.
 * PART 2 — FOR AI / DEVELOPERS: IMP-399 (click-through audit: incomplete imported records).
 */
import type { ImprovementEntry } from '../types';

export const IMP_399: ImprovementEntry = {
  id: 'IMP-399',
  claimToken: 'aa31eba6-4046-46de-a2e0-539bd50f1a57',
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
      rationale:
        'One rule, one place: the importer, the toast and the test read the same predicate, so a later "allow blank names" tweak cannot diverge between them.',
    },
    {
      filePath: 'src/hooks/workspaceStore/backupImportController.ts',
      requiredSubstrings: ['partitionIdentifiableImportedAnimals', 'describeSkippedImportedAnimals'],
      rationale:
        'The merge branch is where an anonymous record used to install; filtering there keeps every other import path honest without touching replace semantics.',
    },
  ],
};