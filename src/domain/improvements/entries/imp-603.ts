/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clearing a species' calendar code did nothing in a workspace restored from
 * an old backup, because the reader ignored case and the writer did not.
 * PART 2 — FOR AI / DEVELOPERS: IMP-603, the code writer matches the species the way the reader does.
 */
import type { ImprovementEntry } from '../types';

export const IMP_603: ImprovementEntry = {
  id: 'IMP-603',
  claimToken: 'e8d25eff-714f-4c41-858d-049b6a8e4cee',
  title: 'Clearing A Species Calendar Code Reaches The Stored Spelling',
  category: 'species-ux',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/calendarImportSettings.ts',
    'src/domain/__tests__/calendarImportSettings.test.ts',
    'src/domain/improvements/claims/IMP-603.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/calendarImportSettings.ts',
      requiredSubstrings: ['const wanted = key.toLowerCase();', 'normalizeSpeciesCodeKey(name).toLowerCase() === wanted'],
    },
    {
      filePath: 'src/domain/__tests__/calendarImportSettings.test.ts',
      requiredSubstrings: ['another spelling of the same species'],
    },
  ],
};
