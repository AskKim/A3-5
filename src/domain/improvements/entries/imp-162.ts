/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Mount the Reports, Journal and Bench Screens.
 * PART 2 — FOR AI / DEVELOPERS: IMP-162, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-162.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_162: ImprovementEntry = {
  id: 'IMP-162',
  title: 'Mount the Reports, Journal and Bench Screens',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/reportsJournalBench.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'", "'src/storage/**'"],
      rationale:
        'A later entry pins the current numbers, so this one only guards the shape: the per-area thresholds must keep existing, or the suites could be deleted while the global gate still passed.',
    },
    {
      filePath: 'src/components/__tests__/reportsJournalBench.render.test.tsx',
      requiredSubstrings: ['Goat Only', 'onCommitEntry', '5★ Only'],
      rationale:
        'These three assertions are the only proof that the catalog really switches species, the bench writes through its commit callback and the journal filters actually run.',
    },
  ],
};
