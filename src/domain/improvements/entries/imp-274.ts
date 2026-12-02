/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ledger Prose Stops Moving the Code Budgets.
 * PART 2 — FOR AI / DEVELOPERS: IMP-274, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-274.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_274: ImprovementEntry = {
  id: 'IMP-274',
  title: 'Ledger Prose Stops Moving the Code Budgets',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'scripts/chunk-budget.json',
    'scripts/verify-chunk-graph.ts',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
    'docs/code-spaghetti-audit.md',
  ],
  invariants: [
    {
      filePath: 'scripts/chunk-budget.json',
      requiredSubstrings: [
        '"dataChunks"',
        '"improvement-registry"',
        '"dataChunkKiB"',
        '"dataChunkKiB"',
      ],
      rationale:
        'Without the declaration the registry prose silently re-enters the code budgets and the per-entry raise treadmill returns.',
    },
    {
      filePath: 'scripts/verify-chunk-graph.ts',
      requiredSubstrings: ['isDataChunk', 'dataChunkKiB', 'no data chunks declared'],
      rationale:
        'The exclusion must stay implemented — and declaring no data chunk is an error, not a default — or the split is cosmetic.',
    },
  ],
};
