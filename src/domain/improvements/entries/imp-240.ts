/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Species Schedule Editor, Milestone Rules and Breed Overrides.
 * PART 2 — FOR AI / DEVELOPERS: IMP-240, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 4 of the file-size handoff). The object and its
 * `prose/imp-240.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_240: ImprovementEntry = {
  id: 'IMP-240',
  title: 'Cover the Species Schedule Editor, Milestone Rules and Breed Overrides',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-29',
  status: 'active',
  files: [
    'vitest.config.ts',
    'scripts/chunk-budget.json',
    'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'This entry carries the current component floors; without them the species editor suite could be deleted while the gate still passed at the old, lower numbers.',
    },
    {
      filePath: 'src/components/__tests__/speciesEditorModal.deep.render.test.tsx',
      requiredSubstrings: ['Save Breed Override', 'Remove Empty Species', 'Confirm Remove Horse'],
      rationale:
        'The breed-override save, the empty-species removal gate and the confirmed delete are the three writes that change schedules or remove a species; a renamed button should fail the suite rather than let those paths go unexercised.',
    },
  ],
};
