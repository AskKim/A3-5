/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ledger Gates Reject Impossible Dates and Dangling Replacements.
 * PART 2 — FOR AI / DEVELOPERS: IMP-143, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-143.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_143: ImprovementEntry = {
  id: 'IMP-143',
  title: 'Ledger Gates Reject Impossible Dates and Dangling Replacements',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/ledgerContract.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/promptRegistry.test.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/ledgerContract.ts',
      requiredSubstrings: ['isRealCalendarDate', 'Date.UTC'],
    },
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
    },
    {
      filePath: 'src/domain/__tests__/promptRegistry.test.ts',
      requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
    },
  ],
};
