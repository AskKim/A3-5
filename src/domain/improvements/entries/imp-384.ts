/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The build check that bounds the improvement registry stopped asking for a
 * hand-measured number on every entry. The ceiling now comes from the size of the registry source
 * itself, so recording a fix no longer reddens `main` until somebody re-pins a budget.
 * PART 2 — FOR AI / DEVELOPERS: IMP-384, allocated from `claims/IMP-384.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move this entry into a `registry-part-0N.ts`
 * file. Prose lives in `../prose/imp-384.ts`. One gate script, one registry pin, one docs row and one
 * plan row — no runtime behaviour, no budget numbers other than the one this change measured.
 */

import type { ImprovementEntry } from '../types';

export const IMP_384: ImprovementEntry = {
  id: 'IMP-384',
  claimToken: '93289651-f01a-43e8-9a46-df67eda583bf',
  title: 'The Registry Data Ceiling Is Derived, Not Re-Pinned',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-375.ts',
    'scripts/README.md',
    'docs/plans/handoff-merge-collisions.yaml',
    'docs/plans/handoff-structural-debt.yaml',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['DATA_CHUNK_SOURCE_RATIOS', 'typescriptSourceBytes', 'dataChunkCeilings'],
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":', '"dataChunks": ['],
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['derived from the source size of what renders into it'],
    },
    {
      filePath: 'src/components/speciesDashboardStoreProps.ts',
      requiredSubstrings: ['bindSpeciesDashboardActions'],
    },
  ],
};
