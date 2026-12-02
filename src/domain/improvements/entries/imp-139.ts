/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: Ratchet Tests That Freeze the Pinned Legacy ID Lists.
 * PART 2 — FOR AI / DEVELOPERS: IMP-139, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-139.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_139: ImprovementEntry = {
  id: 'IMP-139',
  title: 'Ratchet Tests That Freeze the Pinned Legacy ID Lists',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-28',
  status: 'active',
  files: [
    'src/domain/__tests__/promptRegistry.test.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/registry-part-05.ts',
    'src/domain/improvements/rationales.ts',
  ],
  invariants: [
    {
      filePath: 'src/domain/__tests__/promptRegistry.test.ts',
      requiredSubstrings: ['ratchets the pinned legacy prompt IDs', 'pinnedSnapshot'],
      rationale:
        'The pin list is the only exemption from the opt-in; without a frozen snapshot a new PRM ID can be appended and skip the gate silently.',
    },
    {
      filePath: 'src/domain/__tests__/improvementRegistry.test.ts',
      requiredSubstrings: ['ratchets the pinned legacy improvement IDs', 'pinnedSnapshot'],
      rationale:
        'The improvement pins need the same ratchet, or a `decidedOn`-less entry passes simply by being added to the list.',
    },
  ],
};
