/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Emit Each Registry Part as Its Own Lazy Data Chunk.
 * PART 2 — FOR AI / DEVELOPERS: IMP-275, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-275.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_275: ImprovementEntry = {
  id: 'IMP-275',
  title: 'Emit Each Registry Part as Its Own Lazy Data Chunk',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: ['vite.config.ts', 'scripts/chunk-budget.json'],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ["'improvement-registry-part-01'", "'improvement-registry-part-05'"],
      rationale:
        'Without the per-part rules the parts collapse back into one chunk, which puts the whole ledger on a single file again.',
    },
  ],
};
