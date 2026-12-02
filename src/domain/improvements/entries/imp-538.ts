/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The four ways a merge used to leave a gate red are now tools that run at the
 * moment the mistake is made: a renumber moves its explanations, a push is gated on the tree it would
 * land, and the two generated files with one safe resolution resolve themselves.
 * PART 2 — FOR AI / DEVELOPERS: IMP-538, `handoff-merge-friction`. The merge plumbing itself lives in
 * `docs/AGENT_RULES_GENERATED_FILES.md`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_538: ImprovementEntry = {
  id: 'IMP-538',
  claimToken: '5d04efe7-a368-41d4-a317-d7cd9629d5e8',
  title: 'A Merge Cannot Inherit A Red It Could Have Caught',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'scripts/registry-entries.ts',
    'scripts/pre-merge-check.ts',
    'scripts/verify-chunk-graph.ts',
    'scripts/merge-chunk-budget.mjs',
    'scripts/install-git-hooks.mjs',
    '.githooks/pre-push',
    '.gitattributes',
    'docs/AGENT_RULES_GENERATED_FILES.md',
    'src/domain/improvements/claims/IMP-538.json',
    'src/domain/improvements/entries/imp-538.ts',
    'src/domain/improvements/prose/imp-538.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/merge-chunk-budget.mjs',
      requiredSubstrings: ['Math.max', '%O'],
    },
    {
      filePath: '.gitattributes',
      requiredSubstrings: [
        'scripts/chunk-budget.json  merge=budget',
        'prompts/preflight/uni/reports/_triage.md  merge=union',
      ],
    },
    {
      filePath: '.githooks/pre-push',
      requiredSubstrings: ['pre-merge:check -- --merged'],
    },
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['rationales: 1.0', 'rationalesSourceTotal'],
    },
    {
      filePath: 'scripts/pre-merge-check.ts',
      requiredSubstrings: ['--is-ancestor', 'FETCH_HEAD'],
    },
  ],
};
