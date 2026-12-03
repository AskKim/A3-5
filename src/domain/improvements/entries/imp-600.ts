/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The pre-push check used to rebuild every generated document inside its own
 * throwaway copy and then pass, so a commit that carried a stale knowledge base could still land —
 * and the next chat inherited a red `main`. It now refuses that tree and names the files to fix.
 * PART 2 — FOR AI / DEVELOPERS: IMP-600, the check judges the tree it is about to land.
 */
import type { ImprovementEntry } from '../types';

export const IMP_600: ImprovementEntry = {
  id: 'IMP-600',
  claimToken: 'd47d8927-af8c-4068-b6d4-d9b674b0254d',
  title: 'The Pre-Merge Check Refuses A Tree Whose Committed Renders Are Stale',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-03',
  status: 'active',
  files: [
    'scripts/pre-merge-check.ts',
    'scripts/post-git-merge.sh',
    'src/domain/__tests__/postGitMergeHook.test.ts',
    'src/domain/improvements/claims/IMP-600.json',
    'src/domain/improvements/entries/imp-599.ts',
    'src/domain/improvements/prose/imp-599.ts',
    'IMPROVEMENTS.md',
    'KNOWLEDGE_BASE.md',
  ],
  invariants: [
    {
      filePath: 'scripts/pre-merge-check.ts',
      requiredSubstrings: ['function staleRenders', 'carry stale renders'],
    },
    {
      filePath: 'src/domain/__tests__/postGitMergeHook.test.ts',
      requiredSubstrings: ['the merge renderer never asked for a knowledge-base render', 'docs/HUMAN_ACK.md'],
    },
  ],
};
