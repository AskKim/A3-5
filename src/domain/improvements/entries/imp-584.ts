/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Two devices that receive the same edits in different orders now agree on the
 * record's value instead of each keeping whatever its arrival order favoured.
 * PART 2 — FOR AI / DEVELOPERS: IMP-584, one total order for operations on the same entity.
 */
import type { ImprovementEntry } from '../types';

export const IMP_584: ImprovementEntry = {
  id: 'IMP-584',
  claimToken: '379ba401-2ffc-4775-9566-cc9a980e7f16',
  title: 'The Same-Entity Operation Order Is One Total Key',
  category: 'diagnostics-sync',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/engine/primitives/genericSync.ts',
    'src/domain/__tests__/sameEntityOrderTransitive.test.ts',
    'src/domain/improvements/claims/IMP-584.json',
    'src/domain/improvements/entries/imp-584.ts',
    'src/domain/improvements/prose/imp-584.ts',
    'IMPROVEMENTS.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/engine/primitives/genericSync.ts',
      requiredSubstrings: [
        'const revA = revisionKey(a.record_rev);',
        'function revisionKey(rev: unknown): number {',
      ],
    },
    {
      filePath: 'src/domain/__tests__/sameEntityOrderTransitive.test.ts',
      requiredSubstrings: [
        'does not cycle when revisions and rev-less operations are mixed',
        'makes two devices converge on the highest revision whatever order they receive it in',
      ],
    },
  ],
};
