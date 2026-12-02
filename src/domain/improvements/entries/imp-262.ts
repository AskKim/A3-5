/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Clip Long Prose in the Two Generated Ledgers.
 * PART 2 — FOR AI / DEVELOPERS: IMP-262, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-262.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_262: ImprovementEntry = {
  id: 'IMP-262',
  title: 'Clip Long Prose in the Two Generated Ledgers',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/domain/ledgerContract.ts',
    'src/domain/improvementRegistry.ts',
    'src/domain/promptRegistry.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'PROMPT_CHANGES.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/ledgerContract.ts',
      requiredSubstrings: ['LEDGER_PROSE_LIMITS', 'export function clipLedgerProse'],
      rationale:
        'Both ledgers must clip through one helper; a second copy of the sentence-boundary rule is how the two generated logs drift apart again.',
    },
  ],
};
