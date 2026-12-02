/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file.
 * PART 2 — FOR AI / DEVELOPERS: IMP-395 (the ledger-prose chunk joins the data budget).
 * Registered through `./index.ts`; its prose lives in `../prose/imp-390.ts`.
 */
import type { ImprovementEntry } from '../types';

export const IMP_395: ImprovementEntry = {
  id: 'IMP-395',
  claimToken: '70a0802d-48fc-462e-ac07-9d71e8b1ad5e',
  title: 'The Ledger Prose Is Data, Not The Largest Code Chunk',
  category: 'ci-tooling',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-01',
  status: 'active',
  files: [
    'scripts/verify-chunk-graph.ts',
    'scripts/chunk-budget.json',
    'src/domain/improvements/entries/imp-384.ts',
    'src/domain/improvements/entries/imp-390.ts',
  ],
  invariants: [
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: ['"ledger-prose"'],
    },
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['DATA_CHUNK_SOURCE_RATIOS', 'dataChunkCeilings', 'typescriptSourceBytes'],
    },
  ],
};
