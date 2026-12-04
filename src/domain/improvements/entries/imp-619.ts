/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Full-suite coverage checks took over 7.5 minutes on a two-core machine.
 * Splitting test files into clean shared-worker buckets, trimming giant setup fixtures where tests
 * do not test sample scale, and calling tsx directly cuts that run under 4.5 minutes with every
 * test and coverage floor kept intact.
 * PART 2 — FOR AI / DEVELOPERS: IMP-619 (supersedes IMP-326 and IMP-392). `vitest.config.ts`
 * partitions test files into `node-shared`, `jsdom-shared`, `node-isolated`, and `jsdom-isolated`
 * projects and uses `maxWorkers: Math.min(4, Math.max(2, availableParallelism()))`, keeping
 * `isolate: true` as root default and for all mock/timer/global-stub/IndexedDB suites.
 */

import type { ImprovementEntry } from '../types';

export const IMP_619: ImprovementEntry = {
  id: 'IMP-619',
  claimToken: '751f3fe1-5085-4315-9c9c-b30b85d8d5ea',
  title: 'Partitioned Vitest Projects, Compact Fixtures, and Direct tsx Cut verify:coverage Time',
  category: 'ci-tooling',
  topic: 'gate-chain',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-04',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/domain/__tests__/testFixtures.ts',
    'src/components/__tests__/support/hubFixture.tsx',
    'src/domain/__tests__/gateScriptsFailClosed.test.ts',
    'src/components/__tests__/diagnosticsAndSupportPanel.deep.render.test.tsx',
    'src/components/__tests__/herdRegistry.render.test.tsx',
    'src/domain/improvements/claims/IMP-619.json',
    'src/domain/improvements/entries/imp-619.ts',
    'src/domain/improvements/prose/imp-619.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: [
        'node-shared',
        'jsdom-shared',
        'node-isolated',
        'jsdom-isolated',
        'isolate: false',
        'maxWorkers: Math.min(4, Math.max(2, availableParallelism()))',
      ],
    },
    {
      filePath: 'src/domain/__tests__/testFixtures.ts',
      requiredSubstrings: ['export function makeCompactSampleSnapshot'],
    },
  ],
  rejected:
    'Flat --no-isolate leaked module state across 81 tests and respawned jsdom/node workers, --pool=threads broke timezone mutation in date-parsing tests, and --pool=vmForks slowed React/jsdom suites.',
};
