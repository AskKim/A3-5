/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Pedigree Explorer Depth, Zoom and Parent Assignment.
 * PART 2 — FOR AI / DEVELOPERS: IMP-183, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-183.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_183: ImprovementEntry = {
  id: 'IMP-183',
  title: 'Cover the Pedigree Explorer Depth, Zoom and Parent Assignment',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/pedigreeExplorer.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The floors this entry earned are now pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the pedigree suite still has to stay in place.',
    },
    {
      filePath: 'src/components/__tests__/pedigreeExplorer.render.test.tsx',
      requiredSubstrings: ['Assign Parent', 'Expand generation 4 plus ancestors', 'Zoom in pedigree'],
      rationale:
        'The parent dialog, the lazy branch boundary and the zoom contract are the three seams that make this a test of the explorer rather than another mount smoke test.',
    },
  ],
};
