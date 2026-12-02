/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Chunk Budgets Get Measured Headroom for the Registry.
 * PART 2 — FOR AI / DEVELOPERS: IMP-261, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-261.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_261: ImprovementEntry = {
  id: 'IMP-261',
  title: 'Chunk Budgets Get Measured Headroom for the Registry',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'scripts/chunk-budget.json',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"chunkCount"',
        '"staticEdges"',
        '"largestChunkKiB"',
        '"precacheKiB"',
        '"maxChunks"',
        '"maxKiB"',
        '"dataChunkKiB"',
      ],
      rationale:
        'The boot ceilings must not move with the data allowance: a raise there would let a shared-sanitizer import pull `fflate` into the boot path silently, which is exactly the regression the Q1 attempt hit.',
    },
  ],
};
