/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The merge audit took the branch it was asked about on trust. Hand it a name that
 * does not exist and it quietly reported a clean audit of nothing, which is the worst answer a gate can
 * give. It now names the ref it could not read.
 * PART 2 — FOR AI / DEVELOPERS: IMP-614, the ref guard on the extracted merge-integrity audit.
 */
import type { ImprovementEntry } from '../types';

export const IMP_614: ImprovementEntry = {
  id: 'IMP-614',
  claimToken: '941571c5-7871-4efd-862a-204a3d3a097a',
  title: 'The Merge Audit Names A Ref It Cannot Read Instead Of Passing',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/lib/merge-integrity.ts',
    'src/domain/__tests__/mergeIntegrityAudit.test.ts',
    'src/domain/improvements/claims/IMP-614.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/lib/merge-integrity.ts',
      requiredSubstrings: ['is not a commit in this clone', 'no merge could be audited'],
    },
    {
      filePath: 'src/domain/__tests__/mergeIntegrityAudit.test.ts',
      requiredSubstrings: ['names an unauditable ref'],
    },
  ],
};
