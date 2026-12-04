/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full test run left the second CPU core idle, so `verify:coverage` took
 * nearly five minutes on this two-core machine. It now starts between two and four workers and the
 * same run finishes in under three.
 * PART 2 — FOR AI / DEVELOPERS: IMP-392, allocated from `claims/IMP-392.json` (claimToken below).
 * Registered through the generated `./index.ts`; never move this entry into a `registry-part-0N.ts`.
 * `vitest.config.ts` gains one line, `maxWorkers: Math.min(4, Math.max(2, availableParallelism() - 1))`.
 * Nothing else about the runner changed: `isolate` stays on and the default forks pool stays, because
 * the threads pool that looked faster surfaced an order-dependent timezone failure instead.
 */
import type { ImprovementEntry } from '../types';

export const IMP_392: ImprovementEntry = {
  id: 'IMP-392',
  claimToken: '0ce2b43c-48fa-40ba-b75b-786a964677d4',
  title: 'The Full Suite Uses Both Cores Instead of One',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'superseded',
  supersededBy: 'IMP-619',
  files: ['vitest.config.ts', 'src/domain/improvements/prose/imp-392.ts', 'EXTRACTION_INVENTORY.md'],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['maxWorkers: Math.min(4, Math.max(2, availableParallelism()))'],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['isolate: true'],
    },
  ],
};
