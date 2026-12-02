/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Turn the Bundle Budgets Into Hard Measured Ratchets.
 * PART 2 — FOR AI / DEVELOPERS: IMP-208, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-208.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_208: ImprovementEntry = {
  id: 'IMP-208',
  title: 'Turn the Bundle Budgets Into Hard Measured Ratchets',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'scripts/chunk-budget.json',
    'scripts/verify-chunk-graph.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: [
        'boot closure gained',
        'precache size',
        '--write-budget',
      ],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"largestChunkKiB"', '"precacheEntries"', '"boot"'],
    },
  ],
};
