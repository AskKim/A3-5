/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Exclude the Diagnostics Ledger From the Precache and Cache It on First Use.
 * PART 2 — FOR AI / DEVELOPERS: IMP-243, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-243.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_243: ImprovementEntry = {
  id: 'IMP-243',
  title: 'Exclude the Diagnostics Ledger From the Precache and Cache It on First Use',
  category: 'stability-pwa',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: ['vite.config.ts', 'src/sw.ts', 'scripts/chunk-budget.json', 'IMPROVEMENTS.md'],
  invariants: [
    {
      filePath: 'vite.config.ts',
      requiredSubstrings: ['globIgnores', "'**/improvement-registry-*.js'", "'**/rationales-*.js'"],
      rationale:
        'The exclusion is the saving; dropping either pattern puts ~700 KiB of ledger prose back into every install.',
    },
    {
      filePath: 'src/sw.ts',
      requiredSubstrings: ['diagnostics-chunks', 'CacheFirst'],
      rationale:
        'Without the runtime route the excluded chunks would be uncacheable, so the panel would need a network on every open rather than only the first.',
    },
  ],
};
