/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A species' calendar code vanished when the keeper typed a code another
 * species already had — the save deleted the old one and refused the new one at once.
 * PART 2 — FOR AI / DEVELOPERS: IMP-612, a taken code leaves the settings untouched.
 */
import type { ImprovementEntry } from '../types';

export const IMP_612: ImprovementEntry = {
  id: 'IMP-612',
  claimToken: '30d1890b-4ffb-44b8-a6bd-54e1ad1cf0a1',
  title: 'Saving A Species Calendar Code Another Species Owns Keeps The Code It Had',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/calendarImportSettings.ts',
    'src/domain/__tests__/calendarImportSettings.test.ts',
    'src/domain/improvements/claims/IMP-612.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarImportSettings.ts',
      requiredSubstrings: [
        'if (cleaned && speciesClaimingCode(current, cleaned, key)) return current;',
        'the data loss the hint warns about but never blocks',
      ],
    },
    {
      filePath: 'src/domain/__tests__/calendarImportSettings.test.ts',
      requiredSubstrings: ['keeps the existing code when the new one belongs to another species'],
    },
  ],
};
