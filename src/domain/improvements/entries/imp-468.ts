/**
 * @license
 * SPDX-License-Identifier: AGPL-3.0-or-later
 *
 * PART 1 — FOR HUMANS: The fold-in advice now looks at the day the log actually ends on, counts the
 * paths the invariants pin as well as the files the entry lists, and knows where component-level
 * storage, sync and diagnostics work and prompt edits belong.
 * PART 2 — FOR AI / DEVELOPERS: IMP-468, row 4 of `handoff-improvement-log-hygiene`. Registered
 * through `./index.ts`, which is generated; the prose lives in `../prose/imp-468.ts`.
 */

import type { ImprovementEntry } from '../types';

export const IMP_468: ImprovementEntry = {
  id: 'IMP-468',
  claimToken: 'de8c108a-d23b-45eb-98e8-196673705274',
  title: 'The Fold-In Advice Follows The Log And Counts What The Gate Checks',
  category: 'ci-tooling',
  topic: 'ledger-registry',
  release: 'post-alpha.3',
  source: 'session',
  decidedOn: '2026-12-02',
  status: 'active',
  files: [
    'src/domain/improvements/granularity.ts',
    'src/domain/__tests__/granularity.test.ts',
    'src/domain/improvements/claims/IMP-468.json',
    'src/domain/improvements/entries/imp-468.ts',
    'src/domain/improvements/prose/imp-468.ts',
    'IMPROVEMENTS.md',
    'MODULES.md',
    'EXTRACTION_INVENTORY.md',
  ],
  invariants: [
    {
      filePath: 'src/domain/improvements/granularity.ts',
      requiredSubstrings: [
        'const auditDay',
        'entryPaths(entry)',
        'src\\/components\\/.*[Ss]torage',
        'prompts\\/',
      ],
    },
    {
      filePath: 'src/domain/__tests__/granularity.test.ts',
      requiredSubstrings: ['audits the newest ledger day when nothing is dated today'],
    },
  ],
};
