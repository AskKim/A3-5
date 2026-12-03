/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The gate that notices a merge quietly reverting a landed fix was itself
 * untested, so the next tidy-up could disarm it while it kept reporting PASS. It now has a test that
 * builds the revert in a throwaway repository and watches the gate name it.
 * PART 2 — FOR AI / DEVELOPERS: IMP-613, the merge-integrity audit extracted and pinned.
 */
import type { ImprovementEntry } from '../types';

export const IMP_613: ImprovementEntry = {
  id: 'IMP-613',
  claimToken: '7bb1197a-8902-4c39-a365-e4e2bec5e665',
  title: 'The Merge-Integrity Arm That Catches A Reverted Fix Is Now Tested',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/lib/merge-integrity.ts',
    'scripts/verify-merge-integrity.ts',
    'src/domain/__tests__/mergeIntegrityAudit.test.ts',
    'src/domain/improvements/claims/IMP-613.json',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/lib/merge-integrity.ts',
      requiredSubstrings: ['kept its own copy of', 'stale allowedDrops entry'],
    },
    {
      filePath: 'src/domain/__tests__/mergeIntegrityAudit.test.ts',
      requiredSubstrings: ['names a merge that kept the other side of a file one side had fixed'],
    },
  ],
};
