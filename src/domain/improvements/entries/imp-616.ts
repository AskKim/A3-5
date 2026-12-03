/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ask the merge audit about a commit older than its starting point and it read an
 * empty range, then told you every recorded exception was stale and could be deleted. Deleting them is
 * what would let the loss they record happen again. It now says the range cannot be read.
 * PART 2 — FOR AI / DEVELOPERS: IMP-616, the ancestry guard on the merge-integrity range.
 */
import type { ImprovementEntry } from '../types';

export const IMP_616: ImprovementEntry = {
  id: 'IMP-616',
  claimToken: '2656527f-d4b9-4b1c-8155-1e1ecd1a9e13',
  title: 'An Older Ref Does Not Make Every Merge-Audit Exemption Stale',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/lib/merge-integrity.ts',
    'src/domain/__tests__/mergeIntegrityAudit.test.ts',
    'src/domain/improvements/claims/IMP-616.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/lib/merge-integrity.ts',
      requiredSubstrings: ['is not an ancestor of', 'no allowedDrops entry is stale'],
    },
    {
      filePath: 'src/domain/__tests__/mergeIntegrityAudit.test.ts',
      requiredSubstrings: ['does not call an allowedDrops entry stale when the audited ref predates the cutoff'],
    },
  ],
};
