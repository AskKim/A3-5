/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A release with modules hidden may report a chunk cycle in a shorter form than
 * the all-active build does, and the ratchet now says so instead of calling it new. Hiding a screen
 * cannot invent a cycle: a reported cycle that names chunks no allowlisted entry holds together
 * still fails in every build.
 * PART 2 — FOR AI / DEVELOPERS: IMP-398. Registered through `./index.ts`, which is generated; do not
 * move it into a `registry-part-0N.ts` file. The prose lives in `../prose/imp-398.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_398: ImprovementEntry = {
  id: 'IMP-398',
  claimToken: 'edc1226c-9caf-43c2-b4e0-d929a6c8e078',
  title: 'A Hidden Build May Shorten A Cycle, Never Invent One',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-cycle-rules.ts',
    'scripts/verify-hidden-builds.ts',
    'src/app/__tests__/chunkCycleRules.test.ts',
    'package.json',
    'scripts/README.md',
    'src/domain/improvements/entries/imp-398.ts',
    'src/domain/improvements/prose/imp-398.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/chunk-cycle-rules.ts',
      requiredSubstrings: [
        'shrunkIntoFrozen',
        'a frozen cycle shortened by a hidden build',
        'stale allowlist entry, allowed because',
      ],
      rationale:
        'The subset rule and the stale-entry warning are one mechanism: deleting either leaves the gate reporting a hidden-build failure it says it allows, and dropping the subset test turns "may shorten a cycle" into "may invent one". They live in the pure module so `chunkCycleRules.test.ts` can pin them without a `dist/` build.',
    },
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['classifyCycles', 'cycleOutcome.failureCount'],
      rationale:
        'A gate that stopped calling the rule would pass every hidden build while the rule sat there tested and unused; the wiring is as load-bearing as the rule itself.',
    },
    {
      filePath: 'scripts/verify-hidden-builds.ts',
      requiredSubstrings: ['admin-cascade', 'all-content', 'route-less'],
      rationale:
        'The three flips are the scenarios a hidden release actually takes: an owned-screen cascade, every content module, and route-less plumbing. Losing one silently narrows what a pre-release check claims to cover.',
    },
  ],
};
