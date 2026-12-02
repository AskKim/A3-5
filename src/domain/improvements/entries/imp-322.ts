/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: A fix entry, in its own file: the registry reserves its next id against
 * main before the entry is written, and the gate refuses an entry that ignores a live claim.
 * PART 2 — FOR AI / DEVELOPERS: IMP-322, allocated from `claims/IMP-322.json` (claimToken below).
 * Registered through the generated `./index.ts`; do not move it into a `registry-part-0N.ts` file.
 */
import type { ImprovementEntry } from '../types';

export const IMP_322: ImprovementEntry = {
  id: 'IMP-322',
  claimToken: '27f88381-a95c-4daa-938d-ba64381e9168',
  title: 'Reserve the Next Improvement Id Against Main Before Writing the Entry',
  category: 'ci-tooling',
  release: 'alpha-3',
  source: 'session',
  decidedOn: '2026-11-30',
  status: 'active',
  files: [
    'src/domain/improvementRegistry.ts',
    'src/domain/__tests__/improvementRegistry.test.ts',
    'src/domain/improvements/types.ts',
    'scripts/improvement-id.ts',
    'scripts/registry-entries.ts',
    'src/domain/improvements/claims/README.md',
    'src/domain/improvements/claims/IMP-322.json',
    'src/domain/improvements/entries/imp-322.ts',
    'src/domain/improvements/README.md',
    'AGENTS.md',
    'package.json',
    'EXTRACTION_INVENTORY.md',
    'IMPROVEMENTS.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvementRegistry.ts',
      requiredSubstrings: ['export function nextFreeImprovementId(', 'Math.max(highest, Number(match[1]))'],
    },
    {
      filePath: 'scripts/improvement-id.ts',
      requiredSubstrings: ["case 'claim':", 'origin/main', 'randomUUID()'],
    },
    {
      filePath: 'scripts/registry-entries.ts',
      requiredSubstrings: ['const CLAIMED_ID_FLOOR = 322;', '...claimedNumbers(),', 'entry.claimToken !== token'],
    },
    {
      filePath: 'src/domain/improvements/README.md',
      requiredSubstrings: ['Reserve the id first', 'claims/IMP-NNN.json', 'claimToken'],
    },
  ],
};
