/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the personal barn journal timeline, editor and exports.
 * PART 2 — FOR AI / DEVELOPERS: IMP-247, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-247.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_247: ImprovementEntry = {
  id: 'IMP-247',
  title: 'Cover the personal barn journal timeline, editor and exports',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/journalScreen.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds: {', "'src/components/**': { statements:"],
      rationale:
        'This entry carries the current component floors; without them the journal suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/journalScreen.deep.render.test.tsx',
      requiredSubstrings: ['Create Journal Entry', 'Reset All Filters', 'Confirm'],
      rationale:
        'Creating an entry, resetting a dead-end filter and confirming a delete are the three paths here that write or destroy stored data; a renamed control should fail the suite rather than stop being exercised.',
    },
  ],
};
