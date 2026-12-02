/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Re-importing our own HerdBoss bundle no longer blanks every rabbit's sex and
 * then reports the parents as wrongly sexed. The pedigree link table is a link table again.
 * PART 2 — FOR AI / DEVELOPERS: IMP-411 (click-through audit: parent sex mismatch on import).
 */
import type { ImprovementEntry } from '../types';

export const IMP_411: ImprovementEntry = {
  id: 'IMP-411',
  claimToken: 'f858ebe6-3814-46e7-a6c8-16c7f4f6e8a1',
  title: 'A Pedigree Link Table Is Not A Second Herd',
  category: 'backup-safety',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'src/domain/importers/herdBossImporter.ts',
    'src/domain/__tests__/exportersRegistry.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/importers/herdBossNormalization.ts',
      requiredSubstrings: ['(?:pedigree|lineage|parent|ancestor)s?', "'pedigree_links'"],
    },
    {
      filePath: 'src/domain/__tests__/exportersRegistry.test.ts',
      requiredSubstrings: ["classification === 'animals'", "classification === 'pedigree_links'"],
    },
  ],
};
