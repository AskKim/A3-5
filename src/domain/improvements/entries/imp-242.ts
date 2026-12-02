/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Workspace Store Pedigree Neighborhood Load.
 * PART 2 — FOR AI / DEVELOPERS: IMP-242, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-242.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_242: ImprovementEntry = {
  id: 'IMP-242',
  title: 'Cover the Workspace Store Pedigree Neighborhood Load',
  category: 'backup-safety',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'vitest.config.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/hooks/__tests__/pedigreeNeighborhood.load.test.tsx',
      requiredSubstrings: ['queryPedigreeNeighborhood', "['E', 'F']", 'clamps the requested depth to eight'],
    },
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ["'src/hooks/**': { statements:", "'src/engine/**': { statements:"],
    },
  ],
};
