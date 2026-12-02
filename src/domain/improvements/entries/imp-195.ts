/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Economics Ledger, Yield and Project-Book Tabs.
 * PART 2 — FOR AI / DEVELOPERS: IMP-195, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-195.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_195: ImprovementEntry = {
  id: 'IMP-195',
  title: 'Cover the Economics Ledger, Yield and Project-Book Tabs',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/economicsLedger.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The floors this entry earned are pinned by the newest entry; keeping only the shape here means the next ratchet cannot be blocked by a stale number while the economics suite still has to stay in place.',
    },
    {
      filePath: 'src/components/__tests__/economicsLedger.render.test.tsx',
      requiredSubstrings: ['General Facility Ledger (2)', 'Save Processing Log', 'Save Project Book', 'Confirm'],
      rationale:
        'The ledger table, the harvest form, the project book and the destructive confirmation are the four contracts this suite exists to protect.',
    },
  ],
};
