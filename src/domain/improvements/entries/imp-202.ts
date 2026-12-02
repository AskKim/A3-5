/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Cover the Animal Editor Status Transitions, Listing, Guards and Delete.
 * PART 2 — FOR AI / DEVELOPERS: IMP-202, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 3 of the file-size handoff). The object and its
 * `prose/imp-202.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_202: ImprovementEntry = {
  id: 'IMP-202',
  title: 'Cover the Animal Editor Status Transitions, Listing, Guards and Delete',
  category: 'diagnostics-sync',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'vitest.config.ts',
    'src/components/__tests__/animalEditor.deep.render.test.tsx',
    'src/domain/improvements/registry-part-05.ts',
    'docs/plans/handoff-coverage-ratchet.yaml',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'vitest.config.ts',
      requiredSubstrings: ['thresholds:', "'src/components/**'"],
      rationale:
        'The component floors are pinned once, by the newest registry entry; this entry only asserts the gate still declares a components area, so the editor suite cannot outlive the ratchet it earned.',
    },
    {
      filePath: 'src/components/__tests__/animalEditor.deep.render.test.tsx',
      requiredSubstrings: ['Offload to OPFS /archives', 'Confirm Over-Capacity & Save', 'Yes, Delete'],
      rationale:
        'The offload prompt, the capacity confirmation and the two-step delete are the irreversible paths this suite exists to protect.',
    },
  ],
};
