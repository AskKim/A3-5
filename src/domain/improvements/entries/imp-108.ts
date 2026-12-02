/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: React-Free Store Ports Factory (`createStorePorts`).
 * PART 2 — FOR AI / DEVELOPERS: IMP-108, retired verbatim from `registry-part-05.ts` into its own
 * module on 2026-12-02 (slice 2 of the file-size handoff). The object and its
 * `prose/imp-108.ts` are unchanged; `IMPROVEMENTS.md` must render identically, and
 * `npm run verify:improvements` is what proves the move was lossless.
 */
import type { ImprovementEntry } from '../types';

export const IMP_108: ImprovementEntry = {
  id: 'IMP-108',
  title: 'React-Free Store Ports Factory (`createStorePorts`)',
  category: 'workflow-polish',
  release: 'alpha-3',
  source: 'session',
  files: [
    'src/hooks/workspaceStore/storePorts.ts',
    'src/hooks/__tests__/storePorts.test.ts',
  ],
  invariants: [
    {
      filePath: 'src/hooks/workspaceStore/storePorts.ts',
      requiredSubstrings: [
        'export function createStorePorts',
        'bumpRecordRevision',
        'allocateNextLogicalCounter',
      ],
      rationale:
        'A second revision allocator or counter source would let two writers mint the same revision for one entity.',
    },
    {
      filePath: 'src/hooks/__tests__/storePorts.test.ts',
      requiredSubstrings: ['keeps going after a rejection'],
      rationale:
        'A rejected mutation that kills the queue silently freezes every later write in the session.',
    },
  ],
};
