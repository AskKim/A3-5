/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full test run left the second CPU core idle, so `verify:coverage` took
 * nearly five minutes on this two-core machine. It now starts between two and four workers and the
 * same run finishes in under three.
 * PART 2 — FOR AI / DEVELOPERS: IMP-390, allocated from `claims/IMP-390.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 * `vitest.config.ts` gains one line, `maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1))`.
 * Nothing else about the runner changed: `isolate` stays on and the default forks pool stays, because
 * the threads pool that looked faster surfaced an order-dependent timezone failure instead.
 */
import type { ImprovementEntry } from '../types';

export const IMP_390: ImprovementEntry = {
  id: 'IMP-390',
  claimToken: '6f1da52c-524a-4742-a521-183b978ea0d9',
  title: 'The Full Suite Uses Both Cores Instead of One',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: ['vitest.config.ts', 'src/domain/improvements/prose/imp-390.ts', 'EXTRACTION_INVENTORY.md'],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1))'],
      rationale:
        'Deleting the line silently returns the suite to the one worker vitest picks from the core count on a two-core machine, which is the 275s run this replaced.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['isolate: true'],
      rationale:
        'The faster worker count is only safe while each test file still gets its own module world; turning isolation off to win more seconds fails 16 files on shared state.',
    },
  ],
};
