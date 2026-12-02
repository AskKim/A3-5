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
      rationale:
        'The derivation is the whole change: without the ratio, the source walk or the derived ceiling the gate falls back to comparing against a number somebody has to remember to raise.',
    },
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"dataChunkKiB":', '"dataChunks": ['],
      rationale:
        'The chunk is still named and its last measurement still recorded, so a reader can see what the ceiling was derived against; the number is no longer what the gate enforces.',
    },
    {
      filePath: 'scripts/README.md',
      requiredSubstrings: ['derived from the source size of what renders into it'],
      rationale:
        'The script table is where an author looks before editing a budget; it has to say that a ledger entry needs no such edit.',
    },
    {
      filePath: 'src/components/speciesDashboardStoreProps.ts',
      requiredSubstrings: ['bindSpeciesDashboardActions'],
      rationale:
        'That plan instructed a chat to adopt or delete a layer three builders already import; the corrected premise is why it was adopted instead of deleted. The plan finished and was deleted (IMP-430), so the pin follows the code that proves the layer is in use.',
    },
  ],
};
