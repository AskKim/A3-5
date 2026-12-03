/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Calendar maths with a missing or infinite day count used to hand the app the
 * literal string `NaN-NaN-NaN`, which then sat in a due date as if it were a real day. It now
 * answers the empty string that every caller already treats as "no date".
 * PART 2 — FOR AI / DEVELOPERS: IMP-588, `addDaysIso` refuses a non-finite offset.
 */
import type { ImprovementEntry } from '../types';

export const IMP_588: ImprovementEntry = {
  id: 'IMP-588',
  claimToken: '6f3f9a6d-2c71-4a55-9a1e-4c1c6d0f8b27',
  title: 'Date Arithmetic Refuses A Non-Finite Day Offset',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'src/domain/models.ts',
    'src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts',
    'src/domain/improvements/claims/IMP-588.json',
    'src/domain/improvements/entries/imp-588.ts',
    'src/domain/improvements/prose/imp-588.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/models.ts',
      requiredSubstrings: ["if (!Number.isFinite(daysOffset)) return '';"],
    },
    {
      filePath: 'src/domain/__tests__/addDaysIsoNonFiniteOffset.test.ts',
      requiredSubstrings: [
        'returns an empty string instead of NaN-NaN-NaN',
        'never hands a caller a string that is neither a real date nor empty',
      ],
    },
  ],
};
