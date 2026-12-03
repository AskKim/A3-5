/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The merge audit treated a cutoff it could not find as a reason to step aside —
 * and stepping aside still ended in a green tick. A full checkout holds every commit, so a missing
 * cutoff there means the setting is wrong, and the gate now says so instead of passing.
 * PART 2 — FOR AI / DEVELOPERS: IMP-615, the cutoff guard on the merge-integrity audit.
 */
import type { ImprovementEntry } from '../types';

export const IMP_615: ImprovementEntry = {
  id: 'IMP-615',
  claimToken: 'be34c0d6-5915-46bc-9a6a-5f36cbfcd018',
  title: 'A Missing Merge-Audit Cutoff Is A Failure, Not A Skip',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/lib/merge-integrity.ts',
    'src/domain/__tests__/mergeIntegrityAudit.test.ts',
    'src/domain/improvements/claims/IMP-615.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/lib/merge-integrity.ts',
      requiredSubstrings: ['is not a commit in this clone', 'the merge audit never ran'],
    },
    {
      filePath: 'src/domain/__tests__/mergeIntegrityAudit.test.ts',
      requiredSubstrings: ['fails a full clone whose configured cutoff'],
    },
  ],
};
