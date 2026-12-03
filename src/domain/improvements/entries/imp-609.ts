/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A species' calendar code vanished when the keeper typed a code another
 * species already had — the save deleted the old one and refused the new one at once.
 * PART 2 — FOR AI / DEVELOPERS: IMP-609, a taken code leaves the settings untouched.
 */
import type { ImprovementEntry } from '../types';

export const IMP_609: ImprovementEntry = {
  id: 'IMP-609',
  claimToken: '4f5e3f6c-fd40-49d3-8ced-d452f7a13166',
  title: 'Saving A Species Calendar Code Another Species Owns Keeps The Code It Had',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/calendarImportSettings.ts',
    'src/domain/__tests__/calendarImportSettings.test.ts',
    'src/domain/improvements/claims/IMP-609.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarImportSettings.ts',
      requiredSubstrings: [
        'if (cleaned && speciesClaimingCode(current, cleaned, key)) return current;',
        'lost data the keeper never asked to clear',
      ],
    },
    {
      filePath: 'src/domain/__tests__/calendarImportSettings.test.ts',
      requiredSubstrings: ['keeps the existing code when the new one belongs to another species'],
    },
  ],
};
