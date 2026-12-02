/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Move Every Coverage Floor Up to What the Suite Actually Holds.
 * PART 2 — FOR AI / DEVELOPERS: IMP-212, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-212.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_212: ImprovementEntry = {
  id: 'IMP-212',
  title: 'Move Every Coverage Floor Up to What the Suite Actually Holds',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-platform-depth.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: [
        'src/domain/**',
        'src/components/**',
        'src/storage/**',
        'src/hooks/**',
        'src/engine/**',
      ],
      rationale:
        'Losing an area glob turns its share of the suite back into global average, which is exactly how one area\u2019s gains pay for another\u2019s gaps.',
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds: {', 'statements: '],
      rationale:
        'The global numbers are pinned here, once, by the newest entry to raise them: an older entry that also pinned them would break on every raise and train the next hand to edit history instead of reading it.',
    },
  ],
};
