/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The full-sweep instructions ran the whole test suite twice, and nothing checked
 * that the instructions still named every gate. Both are fixed here.
 * PART 2 — FOR AI / DEVELOPERS: IMP-374. Registered through `./index.ts`, which is generated; do not
 * move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_374: ImprovementEntry = {
  id: 'IMP-374',
  claimToken: 'e3b3fdc6-2896-4132-88d5-8329a103ed04',
  title: 'One Suite Run Per Sweep, and a Sweep Table the Parity Gate Can Police',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/verify-sweep-parity.ts',
    'AGENTS.md',
    'scripts/README.md',
    'src/domain/improvements/claims/IMP-374.json',
    'src/domain/__tests__/sweepParity.test.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-sweep-parity.ts',
      requiredSubstrings: ['Phase 1', 'SWEEP_ONLY', 'the full-sweep table', 'sweepRows'],
    },
    {
      filePath: 'docs/agent/FULL_SWEEP_RUNBOOK.md',
      requiredSubstrings: ['| 8c | Hidden modules |', 'with the full suite running once inside'],
    },
    {
      filePath: 'src/domain/__tests__/sweepParity.test.ts',
      requiredSubstrings: ['npm test', 'verify:hidden-omission', 'is not satisfied by prose'],
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['never names a gate CI runs'],
    },
  ],
};
