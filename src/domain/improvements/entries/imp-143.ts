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
      rationale:
        'A regex-shaped date is not a real date; only a UTC round-trip rejects an impossible month or day while keeping leap days valid.',
    },
    {
      filePath: 'src/domain/promptRegistry.ts',
      requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
      rationale:
        'The prompt gate has to validate the value it renders into the heading and resolve `supersededBy`, or a typo becomes a permanent dangling reference.',
    },
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['isRealCalendarDate', 'knownIds'],
      rationale:
        'The improvement gate needs the same two checks; otherwise only one ledger rejects impossible dates and dangling replacements.',
    },
    {
      filePath: 'src/domain/__tests__/promptRegistry.test.ts',
      requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
      rationale:
        'The rejection has to be asserted, not assumed: the impossible month, the missing February day and the leap day pin the boundary.',
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['rejects an impossible decidedOn', 'real calendar date'],
      rationale:
        'Both gates are separate functions, so each needs its own value-validation test rather than one shared expectation.',
    },
  ],
};
